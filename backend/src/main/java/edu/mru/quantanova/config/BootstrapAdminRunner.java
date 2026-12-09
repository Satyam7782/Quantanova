package edu.mru.quantanova.config;

import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Bootstraps an initial SUPER_ADMIN only when explicitly enabled via environment variables
 * and when no SUPER_ADMIN account exists in quantanova_db.
 */
@Component
public class BootstrapAdminRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminRunner.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.bootstrap.enabled:false}")
    private boolean bootstrapEnabled;

    @Value("${app.admin.bootstrap.name:}")
    private String bootstrapName;

    @Value("${app.admin.bootstrap.email:}")
    private String bootstrapEmail;

    @Value("${app.admin.bootstrap.password:}")
    private String bootstrapPassword;

    public BootstrapAdminRunner(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!bootstrapEnabled) {
            return;
        }
        if (userRepository.countByRole(Role.SUPER_ADMIN) > 0) {
            return;
        }
        if (bootstrapEmail.isBlank() || bootstrapPassword.length() < 12) {
            log.warn("Admin bootstrap enabled but email or 12+ char password missing; skipping.");
            return;
        }
        if (userRepository.existsByEmailIgnoreCase(bootstrapEmail.trim())) {
            return;
        }

        User admin = new User();
        admin.setFullName(bootstrapName.isBlank() ? "QuantaNova Super Admin" : bootstrapName.trim());
        admin.setEmail(bootstrapEmail.trim().toLowerCase());
        admin.setPasswordHash(passwordEncoder.encode(bootstrapPassword));
        admin.setRole(Role.SUPER_ADMIN);
        admin.setActive(true);
        userRepository.save(admin);
        log.info("Bootstrapped initial SUPER_ADMIN account for {}", admin.getEmail());
    }
}
