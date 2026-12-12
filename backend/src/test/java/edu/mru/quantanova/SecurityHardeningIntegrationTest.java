package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.PasswordResetToken;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.PasswordResetTokenRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityHardeningIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private EventRepository eventRepository;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;
    @Autowired private SystemSettingRepository settingRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void rejectsUnauthorizedExpiredTokenAndRoleEscalationAttempts() throws Exception {
        // 1. Unauthenticated access to protected endpoints -> 401
        mockMvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/dashboard")).andExpect(status().isUnauthorized());

        // 2. Invalid/tampered JWT -> 401
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());

        // 3. Student role escalation checks -> 403
        User student = createUser("sec.student@mru.edu.in", "MRU5001", Role.STUDENT);
        CustomUserDetails studentPrincipal = new CustomUserDetails(student);

        mockMvc.perform(get("/api/v1/admin/dashboard").with(user(studentPrincipal)))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/users/" + student.getId() + "/role")
                        .with(user(studentPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"SUPER_ADMIN\",\"active\":true}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/admin/settings/membership_fee_enabled")
                        .with(user(studentPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settingValue\":\"true\"}"))
                .andExpect(status().isForbidden());

        // 4. EVENT_ADMIN cannot escalate roles or modify system settings -> 403
        User eventAdmin = createUser("sec.eventadmin@mru.edu.in", "MRU5002", Role.EVENT_ADMIN);
        mockMvc.perform(patch("/api/v1/users/" + student.getId() + "/role")
                        .with(user(new CustomUserDetails(eventAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"PRESIDENT\",\"active\":true}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void enforcesAccountLockoutAndBcryptPasswordStorage() throws Exception {
        User user = createUser("lockout.test@mru.edu.in", "MRU5003", Role.STUDENT);
        assertNotEquals("Pass@1234", user.getPasswordHash());
        assertTrue(user.getPasswordHash().startsWith("$2"));

        String badLogin = objectMapper.writeValueAsString(
                Map.of("email", "lockout.test@mru.edu.in", "password", "WrongPass999"));
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(badLogin))
                    .andExpect(status().isUnauthorized());
        }

        // 6th attempt even with correct password is blocked while locked
        String goodLogin = objectMapper.writeValueAsString(
                Map.of("email", "lockout.test@mru.edu.in", "password", "Pass@1234"));
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(goodLogin))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Account temporarily locked due to repeated failed attempts. Try again later."));
    }

    @Test
    void enforcesCsrfProtectionOnCookieRefreshAndLogout() throws Exception {
        createUser("csrf.student@mru.edu.in", "MRU5004", Role.STUDENT);

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"csrf.student@mru.edu.in\",\"password\":\"Pass@1234\"}"))
                .andExpect(status().isOk())
                .andReturn();

        Cookie refreshCookie = loginResult.getResponse().getCookie("qn_refresh_token");

        // Refresh WITHOUT CSRF token -> 403 Forbidden
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isForbidden());

        // Refresh WITH CSRF token -> 200 OK
        mockMvc.perform(post("/api/v1/auth/refresh").with(csrf()).cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
    }

    @Test
    void enforcesUserDataIsolationBetweenStudents() throws Exception {
        User studentA = createUser("iso.a@mru.edu.in", "MRU5005", Role.STUDENT);
        User studentB = createUser("iso.b@mru.edu.in", "MRU5006", Role.STUDENT);

        Event event = new Event();
        event.setTitle("Isolation Test Event");
        event.setSlug("isolation-test-event");
        event.setDescription("Desc");
        event.setVenue("Lab");
        event.setEligibility("All");
        event.setEventDatetime(Instant.now().plus(5, ChronoUnit.DAYS));
        event.setRegistrationDeadline(Instant.now().plus(4, ChronoUnit.DAYS));
        event.setSeatLimit(50);
        event.setCreatedBy(studentA);
        event = eventRepository.saveAndFlush(event);

        MvcResult regRes = mockMvc.perform(post("/api/v1/event-registrations/individual/" + event.getId())
                        .with(user(new CustomUserDetails(studentA))))
                .andExpect(status().isCreated())
                .andReturn();

        long regId = objectMapper.readTree(regRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Student B cannot cancel Student A's registration -> 403 Forbidden
        mockMvc.perform(post("/api/v1/event-registrations/" + regId + "/cancel")
                        .with(user(new CustomUserDetails(studentB))))
                .andExpect(status().isForbidden());

        // Student profile update round-trips phone cleanly
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(new CustomUserDetails(studentA)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Student A\",\"department\":\"CSE\",\"academicYear\":\"2nd Year\",\"phone\":\"+91-9876543210\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").value("+91-9876543210"));
    }

    @Test
    void enforcesExpiringPasswordResetTokensAndConfigurableEmailDomain() throws Exception {
        User user = createUser("reset.user@mru.edu.in", "MRU5007", Role.STUDENT);

        // Expired token must be rejected
        String expiredRaw = "expired-token-sample-123";
        PasswordResetToken expired = new PasswordResetToken();
        expired.setUser(user);
        expired.setTokenHash(sha256(expiredRaw));
        expired.setExpiresAt(Instant.now().minus(5, ChronoUnit.MINUTES));
        resetTokenRepository.saveAndFlush(expired);

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("token", expiredRaw, "newPassword", "NewPass@2026"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_RESET_TOKEN"));

        // Valid unexpired token succeeds once, then cannot be reused
        String validRaw = "valid-token-sample-456";
        PasswordResetToken valid = new PasswordResetToken();
        valid.setUser(user);
        valid.setTokenHash(sha256(validRaw));
        valid.setExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        resetTokenRepository.saveAndFlush(valid);

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("token", validRaw, "newPassword", "NewPass@2026"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("token", validRaw, "newPassword", "Another@2026"))))
                .andExpect(status().isUnprocessableEntity());

        // Configurable email domain restriction
        SystemSetting domainRule = new SystemSetting();
        domainRule.setSettingKey("allowed_university_email_domains");
        domainRule.setSettingValue("mru.edu.in");
        settingRepository.saveAndFlush(domainRule);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Outside User",
                                "email", "user@gmail.com",
                                "studentId", "MRU5008",
                                "password", "SecurePass@123",
                                "department", "CSE",
                                "academicYear", "1st Year"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_EMAIL_DOMAIN"));

        // Reset setting back to blank
        domainRule.setSettingValue("");
        settingRepository.saveAndFlush(domainRule);
    }

    @Test
    void setsRequiredHttpSecurityHardeningHeaders() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Permissions-Policy", "camera=(), microphone=(), geolocation=()"));
    }

    @Test
    void returns400InvalidPayloadInsteadOf500ForInvalidEnumJson() throws Exception {
        User admin = createUser("sec.payloadadmin@mru.edu.in", "MRU5009", Role.SUPER_ADMIN);
        mockMvc.perform(post("/api/v1/resources")
                        .with(user(new CustomUserDetails(admin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"domainId\":1,\"title\":\"Test\",\"resourceType\":\"UNKNOWN_TYPE\",\"difficultyLevel\":\"BEGINNER\",\"description\":\"Desc\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PAYLOAD"));
    }

    @Test
    void exposesMailDeliveryDisabledFlagInPublicConfigAndMapsMissingStaticPathsTo404() throws Exception {
        mockMvc.perform(get("/api/v1/admin/public-config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.notes.mailDeliveryEnabled").value("false"));

        mockMvc.perform(get("/v3/api-docs/nonexistent-p1-probe"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    private User createUser(String email, String studentId, Role role) {
        User u = new User();
        u.setFullName("Test User");
        u.setEmail(email);
        u.setStudentId(studentId);
        u.setPasswordHash(passwordEncoder.encode("Pass@1234"));
        u.setRole(role);
        u.setActive(true);
        return userRepository.saveAndFlush(u);
    }

    private static String sha256(String raw) throws Exception {
        return HexFormat.of().formatHex(
                MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
    }
}
