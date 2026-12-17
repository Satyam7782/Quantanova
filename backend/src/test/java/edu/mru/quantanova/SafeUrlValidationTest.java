package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.SafeUrlValidator;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SafeUrlValidationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private TechnologyDomainRepository domainRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void unitValidatorRejectsDangerousSchemesAndPreservesSafeUrls() {
        assertNull(SafeUrlValidator.validateOptionalUrlOrPath(null, "Optional URL"));
        assertNull(SafeUrlValidator.validateOptionalUrlOrPath("   ", "Optional URL"));

        String[] badInputs = {
                "javascript:alert(1)",
                "  JaVaScRiPt:alert(document.cookie)",
                "jav\tascript:alert(1)",
                "data:text/html,<script>alert(1)</script>",
                "vbscript:msgbox(1)",
                "file:///etc/passwd",
                "ftp://example.org/file",
                "//evil.example/phish",
                "https:\\\\evil.example",
                "/uploads/../secret",
                "/javascript:alert(1)",
                "https://user:pass@evil.example/login",
                "example.org/no-scheme"
        };
        for (String bad : badInputs) {
            BusinessRuleException ex = assertThrows(
                    BusinessRuleException.class,
                    () -> SafeUrlValidator.validateOptionalUrlOrPath(bad, "Test URL"),
                    "Expected rejection for: " + bad);
            assertEquals("INVALID_URL", ex.getCode());
        }

        assertThrows(
                BusinessRuleException.class,
                () -> SafeUrlValidator.validateRequiredUrlOrPath("   ", "Required URL"));

        assertEquals(
                "https://github.com/Satyam7782/Quantanova",
                SafeUrlValidator.validateOptionalUrlOrPath("  https://github.com/Satyam7782/Quantanova  ", "Repo URL"));
        assertEquals(
                "http://localhost:5173/demo",
                SafeUrlValidator.validateOptionalUrlOrPath("http://localhost:5173/demo", "Demo URL"));
        assertEquals(
                "/api/v1/uploads/files/gallery/550e8400-e29b-41d4-a716-446655440000.png",
                SafeUrlValidator.validateOptionalUrlOrPath(
                        "/api/v1/uploads/files/gallery/550e8400-e29b-41d4-a716-446655440000.png",
                        "Gallery URL"));
        assertEquals("/resources", SafeUrlValidator.validateOptionalUrlOrPath("/resources", "Docs"));
    }

    @Test
    void contentAndEventEndpointsRejectUnsafeSchemesAcrossStudentAndAdminWrites() throws Exception {
        User student = createUser(Role.STUDENT, "urlstud");
        User superAdmin = createUser(Role.SUPER_ADMIN, "urlsa");
        TechnologyDomain domain = ensureDomain("quantum-url-sec-" + UUID.randomUUID().toString().substring(0, 6));

        // 1. Student project submission cannot smuggle javascript: URLs
        mockMvc.perform(post("/api/v1/projects")
                        .with(user(new CustomUserDetails(student)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "domainId", domain.getId(),
                                "title", "Unsafe Repo URL Test",
                                "summary", "Testing scheme validation",
                                "details", "Detailed writeup",
                                "leadNames", "Student Tester",
                                "repoUrl", "javascript:alert(1)"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_URL"));

        // Safe student project URLs (/resources and https://) remain accepted
        mockMvc.perform(post("/api/v1/projects")
                        .with(user(new CustomUserDetails(student)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "domainId", domain.getId(),
                                "title", "Safe URL Test Project",
                                "summary", "Valid links preserved",
                                "details", "Detailed writeup",
                                "leadNames", "Student Tester",
                                "repoUrl", "https://github.com/Satyam7782/Quantanova",
                                "documentationUrl", "/resources"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.repoUrl").value("https://github.com/Satyam7782/Quantanova"))
                .andExpect(jsonPath("$.data.documentationUrl").value("/resources"));

        // 2. Resource creation rejects data: URI
        mockMvc.perform(post("/api/v1/resources")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "domainId", domain.getId(),
                                "title", "Unsafe Resource",
                                "resourceType", "GUIDE",
                                "difficultyLevel", "BEGINNER",
                                "description", "Scheme test",
                                "resourceUrl", "data:text/html,<script>alert(1)</script>",
                                "membersOnly", false))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_URL"));

        // 3. Achievement rejects vbscript: URI
        mockMvc.perform(post("/api/v1/achievements")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Unsafe Achievement",
                                "category", "Competition",
                                "description", "Scheme test",
                                "achievedDate", LocalDate.now().toString(),
                                "recipients", "Team QN",
                                "proofUrl", "vbscript:msgbox(1)"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_URL"));

        // 4. Gallery rejects protocol-relative // URI
        mockMvc.perform(post("/api/v1/gallery")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Protocol Relative Gallery",
                                "category", "Events",
                                "mediaType", "IMAGE",
                                "imageUrl", "//evil.example/banner.png"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_URL"));

        // 5. Committee rejects javascript: LinkedIn URI
        mockMvc.perform(post("/api/v1/committee")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Lead Test",
                                "designation", "Technical Lead",
                                "domainFocus", "Cybersecurity",
                                "department", "CSE",
                                "termYear", "2026-2027",
                                "linkedinUrl", "javascript:alert(document.cookie)",
                                "displayOrder", 1,
                                "active", true))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_URL"));

        // 6. Event rejects javascript: posterUrl
        Instant now = Instant.now();
        mockMvc.perform(post("/api/v1/events")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("title", "Unsafe Event Poster"),
                                Map.entry("description", "Poster scheme check"),
                                Map.entry("posterUrl", "javascript:alert(1)"),
                                Map.entry("eventDatetime", now.plus(5, ChronoUnit.DAYS).toString()),
                                Map.entry("venue", "MRU Hall"),
                                Map.entry("eligibility", "All Students"),
                                Map.entry("registrationDeadline", now.plus(3, ChronoUnit.DAYS).toString()),
                                Map.entry("seatLimit", 50),
                                Map.entry("allowTeamRegistration", false),
                                Map.entry("minTeamSize", 1),
                                Map.entry("maxTeamSize", 1),
                                Map.entry("cancellationAllowed", true),
                                Map.entry("cancellationCutoffHours", 12)))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_URL"));
    }

    private User createUser(Role role, String prefix) {
        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        User u = new User();
        u.setFullName(prefix + " " + token);
        u.setEmail(prefix + "." + token + "@mru-test.example");
        u.setStudentId(("U" + token).toUpperCase());
        u.setDepartment("CSE");
        u.setAcademicYear("3rd Year");
        u.setPasswordHash(passwordEncoder.encode("StrongPass@123"));
        u.setRole(role);
        u.setActive(true);
        return userRepository.saveAndFlush(u);
    }

    private TechnologyDomain ensureDomain(String slug) {
        TechnologyDomain d = new TechnologyDomain();
        d.setName("Domain " + slug);
        d.setSlug(slug);
        d.setTagline("Security check");
        d.setIntroduction("Intro");
        d.setLearningOpportunities("Labs");
        d.setActivities("Workshops");
        d.setDisplayOrder(99);
        d.setActive(true);
        return domainRepository.saveAndFlush(d);
    }
}
