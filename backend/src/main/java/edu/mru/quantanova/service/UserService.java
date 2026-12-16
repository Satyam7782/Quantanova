package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.admin.AdminDtos.CreateAdminUserRequest;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateUserRoleRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.UpdateProfileRequest;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.UserMapper;
import edu.mru.quantanova.repository.UserRepository;
import java.net.URI;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private static final Pattern SAFE_AVATAR_PATH = Pattern.compile(
            "^/api/v1/uploads/files/avatars/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$");

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private NotificationService notificationService;
    private StorageService storageService;
    private TransactionTemplate readOnlyNewTxTemplate;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Autowired(required = false)
    public void setStorageService(StorageService storageService) {
        this.storageService = storageService;
    }

    @Autowired(required = false)
    public void setTransactionManager(PlatformTransactionManager transactionManager) {
        if (transactionManager != null) {
            TransactionTemplate template = new TransactionTemplate(transactionManager);
            template.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            template.setReadOnly(true);
            this.readOnlyNewTxTemplate = template;
        }
    }

    public UserService(
            UserRepository userRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return userMapper.toSummaryDto(user);
    }

    @Transactional
    public UserSummaryDto updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String previousAvatarUrl = user.getAvatarUrl();

        user.setFullName(request.fullName().trim());
        user.setDepartment(request.department().trim());
        user.setAcademicYear(request.academicYear().trim());
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        if (request.avatarUrl() != null) {
            String normalizedAvatarUrl = validateAndNormalizeAvatarUrl(request.avatarUrl(), previousAvatarUrl);
            if (normalizedAvatarUrl != null
                    && !Objects.equals(normalizedAvatarUrl, previousAvatarUrl)
                    && userRepository.existsByAvatarUrlAndIdNot(normalizedAvatarUrl, userId)) {
                throw new BusinessRuleException(
                        "INVALID_AVATAR_URL",
                        "Profile avatar cannot reference another account's avatar");
            }
            user.setAvatarUrl(normalizedAvatarUrl);
        }
        User saved = userRepository.save(user);
        auditService.record(saved, "PROFILE_UPDATED", "users", saved.getId().toString(), null);
        scheduleOrphanAvatarCleanupIfNeeded(saved.getId(), previousAvatarUrl, saved.getAvatarUrl());
        return userMapper.toSummaryDto(saved);
    }

    private String validateAndNormalizeAvatarUrl(String rawAvatarUrl, String existingAvatarUrl) {
        String trimmed = rawAvatarUrl.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > 500) {
            throw new BusinessRuleException("INVALID_AVATAR_URL", "Avatar URL must not exceed 500 characters");
        }
        if (SAFE_AVATAR_PATH.matcher(trimmed).matches()) {
            return trimmed;
        }
        // Preserve untouched pre-existing legacy HTTPS avatars while blocking any new external URLs.
        if (existingAvatarUrl != null
                && existingAvatarUrl.trim().equals(trimmed)
                && isLegacyHttpsUrl(trimmed)) {
            return trimmed;
        }
        throw new BusinessRuleException(
                "INVALID_AVATAR_URL",
                "Profile avatar must be an uploaded avatar image path");
    }

    private static boolean isLegacyHttpsUrl(String candidate) {
        try {
            URI uri = URI.create(candidate);
            return "https".equalsIgnoreCase(uri.getScheme())
                    && uri.getHost() != null
                    && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ignored) {
            return false;
        }
    }

    private void scheduleOrphanAvatarCleanupIfNeeded(Long userId, String previousAvatarUrl, String currentAvatarUrl) {
        if (storageService == null
                || previousAvatarUrl == null
                || Objects.equals(previousAvatarUrl, currentAvatarUrl)
                || !SAFE_AVATAR_PATH.matcher(previousAvatarUrl).matches()) {
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()
                && TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    cleanupOrphanedAvatar(userId, previousAvatarUrl);
                }
            });
            return;
        }
        cleanupOrphanedAvatar(userId, previousAvatarUrl);
    }

    private void cleanupOrphanedAvatar(Long userId, String previousAvatarUrl) {
        if (!SAFE_AVATAR_PATH.matcher(previousAvatarUrl).matches()) {
            return;
        }
        String[] parts = UploadValidator.parseStoredLocationUrl(previousAvatarUrl);
        if (parts == null || !"avatars".equals(parts[0])) {
            return;
        }
        String objectKey = parts[0] + "/" + parts[1];
        try {
            // Re-check persisted state in a fresh read transaction so concurrent updates restoring this object are never deleted.
            if (isAvatarStillReferenced(previousAvatarUrl)) {
                log.info("Skipping avatar orphan cleanup because object remains referenced [userId={}, key={}]",
                        userId, objectKey);
                return;
            }
            boolean deleted = storageService.deleteStoredObject(previousAvatarUrl);
            if (!deleted) {
                log.warn("Avatar orphan cleanup deferred for reconciliation [userId={}, key={}, status=storage_error]",
                        userId, objectKey);
            }
        } catch (RuntimeException ex) {
            log.warn("Avatar orphan cleanup deferred for reconciliation [userId={}, key={}, error={}]",
                    userId, objectKey, ex.getClass().getSimpleName());
        }
    }

    private boolean isAvatarStillReferenced(String avatarUrl) {
        if (readOnlyNewTxTemplate != null) {
            return Boolean.TRUE.equals(readOnlyNewTxTemplate.execute(
                    status -> userRepository.existsByAvatarUrl(avatarUrl)));
        }
        return userRepository.existsByAvatarUrl(avatarUrl);
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummaryDto> listUsers(Pageable pageable) {
        Page<UserSummaryDto> page = userRepository.findAll(pageable).map(userMapper::toSummaryDto);
        return PagedResponse.from(page);
    }

    @Transactional
    public UserSummaryDto createAdminUser(Long actorId, CreateAdminUserRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));

        if (!request.role().isAdmin()) {
            throw new BusinessRuleException("INVALID_ADMIN_ROLE", "Admin provisioning requires an administrative role");
        }
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        String cleanStudentId = request.studentId() != null && !request.studentId().isBlank()
                ? request.studentId().trim().toUpperCase(Locale.ROOT)
                : null;
        if (cleanStudentId != null && userRepository.existsByStudentIdIgnoreCase(cleanStudentId)) {
            throw new DuplicateResourceException("An account with this ID already exists");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setStudentId(cleanStudentId);
        user.setDepartment(request.department() != null && !request.department().isBlank() ? request.department().trim() : "Administration");
        user.setAcademicYear("Administration");
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setActive(true);
        User saved = userRepository.save(user);
        auditService.record(actor, "ADMIN_USER_CREATED", "users", saved.getId().toString(),
                "{\"role\":\"" + request.role().name() + "\"}");
        if (notificationService != null) {
            notificationService.notifyUser(
                    saved,
                    NotificationCategory.ADMINISTRATIVE,
                    "Administrative Account Provisioned",
                    "Your QuantaNova account was created with role " + saved.getRole().name() + ".",
                    saved.getRole().isAdmin() ? "/admin/profile" : "/portal/profile",
                    "user",
                    saved.getId());
        }
        return userMapper.toSummaryDto(saved);
    }

    @Transactional
    public UserSummaryDto updateRoleAndStatus(Long actorId, Long targetUserId, UpdateUserRoleRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));

        if (actor.getId().equals(target.getId()) && !request.active()) {
            throw new BusinessRuleException("SELF_DEACTIVATION_BLOCKED", "Administrators cannot deactivate their own account");
        }
        if (target.getRole() == Role.SUPER_ADMIN
                && target.isActive()
                && (request.role() != Role.SUPER_ADMIN || !request.active())
                && userRepository.countByRoleAndActiveTrue(Role.SUPER_ADMIN) <= 1) {
            throw new BusinessRuleException(
                    "LAST_SUPER_ADMIN_PROTECTED",
                    "Cannot demote or deactivate the last active Super Admin");
        }

        target.setRole(request.role());
        target.setActive(request.active());
        User saved = userRepository.save(target);
        auditService.record(actor, "USER_ROLE_UPDATED", "users", saved.getId().toString(),
                "{\"role\":\"" + request.role().name() + "\",\"active\":" + request.active() + "}");
        if (notificationService != null && saved.isActive()) {
            notificationService.notifyUser(
                    saved,
                    NotificationCategory.ADMINISTRATIVE,
                    "Account Role Updated",
                    "Your account role is now " + saved.getRole().name() + ".",
                    saved.getRole().isAdmin() ? "/admin/profile" : "/portal/profile",
                    "user",
                    saved.getId());
        }
        return userMapper.toSummaryDto(saved);
    }
}
