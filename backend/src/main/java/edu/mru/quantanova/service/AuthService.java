package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.auth.AuthDtos.AdminRecoveryTokenResponse;
import edu.mru.quantanova.dto.auth.AuthDtos.AuthTokenResponse;
import edu.mru.quantanova.dto.auth.AuthDtos.ChangePasswordRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.LoginRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.PasswordRecoveryRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.ResetPasswordRequest;
import edu.mru.quantanova.dto.auth.RegisterRequest;
import edu.mru.quantanova.entity.PasswordResetToken;
import edu.mru.quantanova.entity.RefreshToken;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.exception.UnauthorizedException;
import edu.mru.quantanova.mapper.UserMapper;
import edu.mru.quantanova.repository.PasswordResetTokenRepository;
import edu.mru.quantanova.repository.RefreshTokenRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.JwtTokenProvider;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final int RESET_TOKEN_MINUTES = 15;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final SystemSettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserMapper userMapper;
    private final AuditService auditService;
    private final PasswordRecoveryDeliveryService recoveryDeliveryService;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            SystemSettingRepository settingRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            UserMapper userMapper,
            AuditService auditService) {
        this(
                userRepository,
                refreshTokenRepository,
                passwordResetTokenRepository,
                settingRepository,
                passwordEncoder,
                jwtTokenProvider,
                userMapper,
                auditService,
                (user, rawToken, expiresAt) -> false);
    }

    @Autowired
    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            SystemSettingRepository settingRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            UserMapper userMapper,
            AuditService auditService,
            PasswordRecoveryDeliveryService recoveryDeliveryService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.settingRepository = settingRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.userMapper = userMapper;
        this.auditService = auditService;
        this.recoveryDeliveryService = recoveryDeliveryService;
    }

    public record AuthSessionResult(AuthTokenResponse response, String rawRefreshToken) {}

    @Transactional
    public AuthSessionResult register(RegisterRequest request) {
        boolean regOpen = settingRepository.findById("public_registration_open")
                .map(s -> Boolean.parseBoolean(s.getSettingValue()))
                .orElse(true);
        if (!regOpen) {
            throw new BusinessRuleException("REGISTRATION_CLOSED", "Public student registration is currently closed");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        validateUniversityEmailDomain(normalizedEmail);
        String normalizedStudentId = request.studentId().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        if (userRepository.existsByStudentIdIgnoreCase(normalizedStudentId)) {
            throw new DuplicateResourceException("An account with this student ID already exists");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setStudentId(normalizedStudentId);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setDepartment(request.department().trim());
        user.setAcademicYear(request.academicYear().trim());
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        // Public registration NEVER assigns administrative roles.
        user.setRole(Role.STUDENT);
        user.setActive(true);

        User saved = userRepository.save(user);
        auditService.record(saved, "USER_REGISTERED", "users", saved.getId().toString(), null);
        return issueSession(saved);
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthSessionResult login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!user.isActive()) {
            throw new UnauthorizedException("Account is inactive. Contact club administration.");
        }

        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new UnauthorizedException("Account temporarily locked due to repeated failed attempts. Try again later.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int nextAttempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(nextAttempts);
            if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(LOCK_MINUTES, ChronoUnit.MINUTES));
            }
            userRepository.save(user);
            auditService.record(user, "LOGIN_FAILED", "users", user.getId().toString(), null);
            throw new UnauthorizedException("Invalid email or password");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);
        String loginAction = user.getRole().isAdmin() ? "ADMIN_LOGIN" : "LOGIN_SUCCESS";
        auditService.record(user, loginAction, "users", user.getId().toString(), null);
        return issueSession(user);
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthSessionResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new UnauthorizedException("Refresh token missing");
        }
        String hash = sha256Hex(rawRefreshToken);
        Instant now = Instant.now();

        // Atomic conditional update guarantees at most one concurrent caller can claim this token.
        int claimed = refreshTokenRepository.markRevokedIfActive(hash, now);
        if (claimed == 0) {
            refreshTokenRepository.findByTokenHash(hash).ifPresent(existing -> {
                if (existing.isRevoked()) {
                    User compromisedUser = existing.getUser();
                    refreshTokenRepository.revokeAllActiveForUser(compromisedUser.getId());
                    auditService.record(
                            compromisedUser,
                            "REFRESH_TOKEN_REPLAY_DETECTED",
                            "refresh_tokens",
                            existing.getId().toString(),
                            null);
                }
            });
            throw new UnauthorizedException("Refresh token expired or revoked");
        }

        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token"));

        User user = existing.getUser();
        if (!user.isActive()) {
            throw new UnauthorizedException("Account is inactive");
        }
        return issueSession(user);
    }

    @Transactional
    public void logout(String rawRefreshToken, Long userId) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            refreshTokenRepository.findByTokenHash(sha256Hex(rawRefreshToken)).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshTokenRepository.save(rt);
            });
        }
        if (userId != null) {
            refreshTokenRepository.revokeAllActiveForUser(userId);
        }
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return userMapper.toSummaryDto(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("INVALID_PASSWORD", "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveForUser(userId);
        auditService.record(user, "PASSWORD_CHANGED", "users", user.getId().toString(), null);
    }

    @Transactional
    public void requestPasswordRecovery(PasswordRecoveryRequest request) {
        // Enumeration-safe recovery: identical response regardless of account status or existence.
        // Only persists and rotates active tokens when delivery actually succeeds so unconfigured
        // local SMTP never invalidates an active SUPER_ADMIN assisted recovery token.
        userRepository.findByEmailIgnoreCase(request.email().trim())
                .filter(User::isActive)
                .ifPresent(user -> {
                    String rawToken = generateSecureToken();
                    Instant expiresAt = Instant.now().plus(RESET_TOKEN_MINUTES, ChronoUnit.MINUTES);
                    boolean emailDelivered = recoveryDeliveryService.deliverResetToken(user, rawToken, expiresAt);

                    if (emailDelivered) {
                        passwordResetTokenRepository.invalidateAllActiveForUser(user.getId());
                        PasswordResetToken resetToken = new PasswordResetToken();
                        resetToken.setUser(user);
                        resetToken.setTokenHash(sha256Hex(rawToken));
                        resetToken.setExpiresAt(expiresAt);
                        resetToken.setUsed(false);
                        passwordResetTokenRepository.save(resetToken);
                    }

                    auditService.record(
                            user,
                            "PASSWORD_RECOVERY_REQUESTED",
                            "users",
                            user.getId().toString(),
                            "{\"emailDelivered\":" + emailDelivered + "}");
                });
    }

    @Transactional
    public AdminRecoveryTokenResponse issueAdminAssistedRecoveryToken(Long actorId, Long targetUserId) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));
        if (!target.isActive()) {
            throw new BusinessRuleException("ACCOUNT_INACTIVE", "Cannot issue recovery token for an inactive account");
        }

        passwordResetTokenRepository.invalidateAllActiveForUser(target.getId());
        String rawToken = generateSecureToken();
        Instant expiresAt = Instant.now().plus(RESET_TOKEN_MINUTES, ChronoUnit.MINUTES);

        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(target);
        resetToken.setTokenHash(sha256Hex(rawToken));
        resetToken.setExpiresAt(expiresAt);
        resetToken.setUsed(false);
        passwordResetTokenRepository.save(resetToken);

        auditService.record(
                actor,
                "ADMIN_RECOVERY_TOKEN_ISSUED",
                "users",
                target.getId().toString(),
                "{\"delivery\":\"ADMIN_ASSISTED\"}");
        return new AdminRecoveryTokenResponse(target.getId(), target.getEmail(), expiresAt, rawToken);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String hash = sha256Hex(request.token().trim());
        Instant now = Instant.now();

        // Atomic single-use claim guarantees concurrent resets with the same token cannot both succeed.
        int claimed = passwordResetTokenRepository.markUsedIfActive(hash, now);
        if (claimed == 0) {
            throw new BusinessRuleException("INVALID_RESET_TOKEN", "Password reset token is invalid or expired");
        }

        PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BusinessRuleException("INVALID_RESET_TOKEN", "Password reset token is invalid or expired"));

        User user = resetToken.getUser();
        if (!user.isActive()) {
            throw new BusinessRuleException("ACCOUNT_INACTIVE", "Account is inactive. Contact club administration.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        passwordResetTokenRepository.invalidateAllActiveForUser(user.getId());
        refreshTokenRepository.revokeAllActiveForUser(user.getId());
        auditService.record(user, "PASSWORD_RESET_COMPLETED", "users", user.getId().toString(), null);
    }

    private void validateUniversityEmailDomain(String email) {
        String allowedDomains = settingRepository.findById("allowed_university_email_domains")
                .map(s -> s.getSettingValue())
                .orElse("");
        if (allowedDomains == null || allowedDomains.isBlank()) {
            return;
        }
        int atIdx = email.lastIndexOf('@');
        String domain = atIdx >= 0 ? email.substring(atIdx + 1).toLowerCase() : "";
        boolean matches = Arrays.stream(allowedDomains.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .filter(d -> !d.isEmpty())
                .anyMatch(domain::equals);
        if (!matches) {
            throw new BusinessRuleException("INVALID_EMAIL_DOMAIN", "Email must belong to an approved university domain");
        }
    }

    private AuthSessionResult issueSession(User user) {
        CustomUserDetails details = new CustomUserDetails(user);
        String accessToken = jwtTokenProvider.generateAccessToken(details);
        String rawRefresh = generateSecureToken();

        RefreshToken tokenEntity = new RefreshToken();
        tokenEntity.setUser(user);
        tokenEntity.setTokenHash(sha256Hex(rawRefresh));
        tokenEntity.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        tokenEntity.setRevoked(false);
        refreshTokenRepository.save(tokenEntity);

        return new AuthSessionResult(
                new AuthTokenResponse(accessToken, jwtTokenProvider.getAccessExpirationMs(), userMapper.toSummaryDto(user)),
                rawRefresh);
    }

    private static String generateSecureToken() {
        byte[] bytes = new byte[48];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256Hex(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
