package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.admin.AdminDtos.CreateAdminUserRequest;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateUserRoleRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.UpdateProfileRequest;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.UserMapper;
import edu.mru.quantanova.repository.UserRepository;
import java.util.Locale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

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
        user.setFullName(request.fullName().trim());
        user.setDepartment(request.department().trim());
        user.setAcademicYear(request.academicYear().trim());
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        User saved = userRepository.save(user);
        auditService.record(saved, "PROFILE_UPDATED", "users", saved.getId().toString(), null);
        return userMapper.toSummaryDto(saved);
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
        return userMapper.toSummaryDto(saved);
    }
}
