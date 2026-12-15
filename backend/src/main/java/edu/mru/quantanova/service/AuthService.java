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
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.exception.RateLimitedException;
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
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final int RESET_TOKEN_MINUTES = 15;
    private static final int ACCOUNT_WINDOW_SECONDS = 60;
    private static final int MAX_LOGIN_ATTEMPTS_PER_ACCOUNT_PER_MIN = 10;
    private static final int MAX_RECOVERY_PER_ACCOUNT_PER_MIN = 3;
    private static final int MAX_ACCOUNT_BUCKETS = 10_000;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private record AccountWindow(long windowStartEpochSec, int count) {}
    private record LoginSnapshot(Long userId, String passwordHash, boolean active, Instant lockedUntil) {}

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final SystemSettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserMapper userMapper;
    private final AuditService auditService;
    private final PasswordRecoveryDeliveryService recoveryDeliveryService;
    private final Map<String, AccountWindow> accountRateWindows = new ConcurrentHashMap<>();

    private TransactionTemplate readTxTemplate;
    private TransactionTemplate writeTxTemplate;
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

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

    @Autowired(required = false)
    public void setTransactionManager(PlatformTransactionManager transactionManager) {
        if (transactionManager != null) {
            TransactionTemplate read = new TransactionTemplate(transactionManager);
            read.setReadOnly(true);
            this.readTxTemplate = read;

            TransactionTemplate write = new TransactionTemplate(transactionManager);
            write.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRED);
            this.writeTxTemplate = write;
        }
    }

    public record AuthSessionResult(AuthTokenResponse response, String rawRefreshToken) {}

    public AuthSessionResult register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        String normalizedStudentId = request.studentId().trim().toUpperCase();

        inReadTransaction(() -> {
            verifyRegistrationPreconditions(normalizedEmail, normalizedStudentId);
            return null;
        });

        // Compute BCrypt(12) outside any database transaction to avoid holding scarce HikariCP connections.
        String passwordHash = passwordEncoder.encode(request.password());

        return inWriteTransaction(() -> {
            verifyRegistrationPreconditions(normalizedEmail, normalizedStudentId);

            User user = new User();
            user.setFullName(request.fullName().trim());
            user.setEmail(normalizedEmail);
            user.setStudentId(normalizedStudentId);
            user.setPasswordHash(passwordHash);
            user.setDepartment(request.department().trim());
            user.setAcademicYear(request.academicYear().trim());
            user.setPhone(request.phone() != null ? request.phone().trim() : null);
            // Public registration NEVER assigns administrative roles.
            user.setRole(Role.STUDENT);
            user.setActive(true);

            User saved = userRepository.save(user);
            auditService.record(saved, "USER_REGISTERED", "users", saved.getId().toString(), null);
            if (notificationService != null) {
                notificationService.notifyUser(
                        saved,
                        NotificationCategory.ANNOUNCEMENT,
                        "Welcome to MRU–QuantaNova",
                        "Your account is active. Complete your profile or explore upcoming club events.",
                        "/portal/profile",
                        "user",
                        saved.getId());
            }
            return issueSession(saved);
        });
    }

    public AuthSessionResult login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        enforceAccountRateLimit("login:" + normalizedEmail, MAX_LOGIN_ATTEMPTS_PER_ACCOUNT_PER_MIN);

        LoginSnapshot snapshot = inReadTransaction(() -> {
            User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                    .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
            if (!user.isActive()) {
                throw new UnauthorizedException("Account is inactive. Contact club administration.");
            }
            if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
                throw new UnauthorizedException("Account temporarily locked due to repeated failed attempts. Try again later.");
            }
            return new LoginSnapshot(user.getId(), user.getPasswordHash(), user.isActive(), user.getLockedUntil());
        });

        // Run slow BCrypt(12) verification outside DB transaction locks.
        boolean passwordMatches = passwordEncoder.matches(request.password(), snapshot.passwordHash());

        AuthSessionResult result = inWriteTransaction(() -> {
            User user = userRepository.findById(snapshot.userId())
                    .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
            if (!user.isActive()) {
                throw new UnauthorizedException("Account is inactive. Contact club administration.");
            }
            if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
                throw new UnauthorizedException("Account temporarily locked due to repeated failed attempts. Try again later.");
            }

            if (!passwordMatches) {
                int nextAttempts = user.getFailedLoginAttempts() + 1;
                user.setFailedLoginAttempts(nextAttempts);
                if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                    user.setLockedUntil(Instant.now().plus(LOCK_MINUTES, ChronoUnit.MINUTES));
                }
                userRepository.save(user);
                auditService.record(user, "LOGIN_FAILED", "users", user.getId().toString(), null);
                // Commit failed-attempt counter and audit log before throwing UnauthorizedException.
                return null;
            }

            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            userRepository.save(user);
            String loginAction = user.getRole().isAdmin() ? "ADMIN_LOGIN" : "LOGIN_SUCCESS";
            auditService.record(user, loginAction, "users", user.getId().toString(), null);
            return issueSession(user);
        });

        if (result == null) {
            throw new UnauthorizedException("Invalid email or password");
        }
        return result;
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

    public void changePassword(Long userId, ChangePasswordRequest request) {
        String existingHash = inReadTransaction(() -> userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"))
                .getPasswordHash());

        if (!passwordEncoder.matches(request.currentPassword(), existingHash)) {
            throw new BusinessRuleException("INVALID_PASSWORD", "Current password is incorrect");
        }
        String newHash = passwordEncoder.encode(request.newPassword());

        inWriteTransaction(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            user.setPasswordHash(newHash);
            userRepository.save(user);
            refreshTokenRepository.revokeAllActiveForUser(userId);
            auditService.record(user, "PASSWORD_CHANGED", "users", user.getId().toString(), null);
            if (notificationService != null) {
                notificationService.notifyUser(
                        user,
                        NotificationCategory.ADMINISTRATIVE,
                        "Password Updated",
                        "Your QuantaNova account password was changed successfully.",
                        user.getRole().isAdmin() ? "/admin/profile" : "/portal/profile",
                        "user",
                        user.getId());
            }
            return null;
        });
    }

    public void requestPasswordRecovery(PasswordRecoveryRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        enforceAccountRateLimit("recovery:" + normalizedEmail, MAX_RECOVERY_PER_ACCOUNT_PER_MIN);

        // Enumeration-safe recovery: identical response regardless of account status or existence.
        User detachedTarget = inReadTransaction(() -> userRepository.findByEmailIgnoreCase(normalizedEmail)
                .filter(User::isActive)
                .orElse(null));
        if (detachedTarget == null) {
            return;
        }

        String rawToken = generateSecureToken();
        Instant expiresAt = Instant.now().plus(RESET_TOKEN_MINUTES, ChronoUnit.MINUTES);

        // Execute outbound SMTP outside DB transactions so slow mail handshakes never stall HikariCP.
        boolean emailDelivered = recoveryDeliveryService.deliverResetToken(detachedTarget, rawToken, expiresAt);

        inWriteTransaction(() -> {
            User user = userRepository.findById(detachedTarget.getId()).orElse(null);
            if (user == null || !user.isActive()) {
                return null;
            }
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
            return null;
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

    public void resetPassword(ResetPasswordRequest request) {
        String hash = sha256Hex(request.token().trim());
        Instant checkTime = Instant.now();

        inReadTransaction(() -> {
            PasswordResetToken existing = passwordResetTokenRepository.findByTokenHash(hash)
                    .orElseThrow(() -> new BusinessRuleException("INVALID_RESET_TOKEN", "Password reset token is invalid or expired"));
            if (existing.isUsed() || existing.getExpiresAt().isBefore(checkTime)) {
                throw new BusinessRuleException("INVALID_RESET_TOKEN", "Password reset token is invalid or expired");
            }
            if (!existing.getUser().isActive()) {
                throw new BusinessRuleException("ACCOUNT_INACTIVE", "Account is inactive. Contact club administration.");
            }
            return null;
        });

        String newHash = passwordEncoder.encode(request.newPassword());

        inWriteTransaction(() -> {
            Instant claimNow = Instant.now();
            // Atomic single-use claim guarantees concurrent resets with the same token cannot both succeed.
            int claimed = passwordResetTokenRepository.markUsedIfActive(hash, claimNow);
            if (claimed == 0) {
                throw new BusinessRuleException("INVALID_RESET_TOKEN", "Password reset token is invalid or expired");
            }

            PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(hash)
                    .orElseThrow(() -> new BusinessRuleException("INVALID_RESET_TOKEN", "Password reset token is invalid or expired"));

            User user = resetToken.getUser();
            if (!user.isActive()) {
                throw new BusinessRuleException("ACCOUNT_INACTIVE", "Account is inactive. Contact club administration.");
            }
            user.setPasswordHash(newHash);
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            userRepository.save(user);

            passwordResetTokenRepository.invalidateAllActiveForUser(user.getId());
            refreshTokenRepository.revokeAllActiveForUser(user.getId());
            auditService.record(user, "PASSWORD_RESET_COMPLETED", "users", user.getId().toString(), null);
            return null;
        });
    }

    private void verifyRegistrationPreconditions(String normalizedEmail, String normalizedStudentId) {
        boolean regOpen = settingRepository.findById("public_registration_open")
                .map(s -> Boolean.parseBoolean(s.getSettingValue()))
                .orElse(true);
        if (!regOpen) {
            throw new BusinessRuleException("REGISTRATION_CLOSED", "Public student registration is currently closed");
        }
        validateUniversityEmailDomain(normalizedEmail);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        if (userRepository.existsByStudentIdIgnoreCase(normalizedStudentId)) {
            throw new DuplicateResourceException("An account with this student ID already exists");
        }
    }

    private <T> T inReadTransaction(Supplier<T> action) {
        if (readTxTemplate == null) {
            return action.get();
        }
        return readTxTemplate.execute(status -> action.get());
    }

    private <T> T inWriteTransaction(Supplier<T> action) {
        if (writeTxTemplate == null) {
            return action.get();
        }
        return writeTxTemplate.execute(status -> action.get());
    }

    private void enforceAccountRateLimit(String key, int maxPerMinute) {
        long nowSec = Instant.now().getEpochSecond();
        if (!accountRateWindows.containsKey(key) && accountRateWindows.size() >= MAX_ACCOUNT_BUCKETS) {
            accountRateWindows.entrySet().removeIf(
                    e -> nowSec - e.getValue().windowStartEpochSec() >= ACCOUNT_WINDOW_SECONDS);
            int excess = accountRateWindows.size() - MAX_ACCOUNT_BUCKETS + 1;
            if (excess > 0) {
                var it = accountRateWindows.keySet().iterator();
                while (it.hasNext() && excess > 0) {
                    it.next();
                    it.remove();
                    excess--;
                }
            }
        }
        AccountWindow updated = accountRateWindows.compute(key, (k, prev) -> {
            if (prev == null || nowSec - prev.windowStartEpochSec() >= ACCOUNT_WINDOW_SECONDS) {
                return new AccountWindow(nowSec, 1);
            }
            return new AccountWindow(prev.windowStartEpochSec(), prev.count() + 1);
        });
        if (updated.count() > maxPerMinute) {
            long retryAfter = Math.max(1L, ACCOUNT_WINDOW_SECONDS - (nowSec - updated.windowStartEpochSec()));
            throw new RateLimitedException("Too many attempts for this account. Please wait before retrying.", retryAfter);
        }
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
