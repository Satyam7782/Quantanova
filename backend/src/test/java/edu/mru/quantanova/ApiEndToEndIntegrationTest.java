package edu.mru.quantanova;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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
class ApiEndToEndIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void openApiDocsAndHealthAreAccessible() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.membershipFeeEnabled").value(false));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("MRU–QuantaNova Platform API")));
    }

    @Test
    void contactFormValidatesInputAndPersistsValidSubmission() throws Exception {
        mockMvc.perform(post("/api/v1/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senderName\":\"\",\"senderEmail\":\"bad\",\"subject\":\"Hi\",\"message\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        mockMvc.perform(post("/api/v1/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "senderName", "Priya Nair",
                                "senderEmail", "priya@mru.edu.in",
                                "subject", "Quantum Workshop Inquiry",
                                "message", "Could you share upcoming workshop prerequisites for beginners?"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("NEW"));
    }

    @Test
    void studentRegistrationMembershipApprovalAndEventLifecycleWorkEndToEnd() throws Exception {
        // 1. Register student publicly
        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Rohan Verma",
                                "email", "rohan.v@mru.edu.in",
                                "studentId", "MRU2699",
                                "password", "SecurePass@123",
                                "department", "CSE",
                                "academicYear", "2nd Year"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.user.role").value("STUDENT"))
                .andReturn();

        String studentJwt = objectMapper.readTree(regRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // 2. Verify STUDENT cannot access admin dashboard (403 Forbidden)
        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + studentJwt))
                .andExpect(status().isForbidden());

        // 3. Student submits membership application
        MvcResult appRes = mockMvc.perform(post("/api/v1/membership-applications")
                        .header("Authorization", "Bearer " + studentJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Rohan Verma",
                                "universityEmail", "rohan.v@mru.edu.in",
                                "studentId", "MRU2699",
                                "department", "CSE",
                                "academicYear", "2nd Year",
                                "contactInfo", "+91-9000000000",
                                "areasOfInterest", "Quantum Computing, AI",
                                "skillsExperience", "Python, Java",
                                "membershipCategory", "TECHNICAL"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andReturn();

        long appId = objectMapper.readTree(appRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // 4. Seed a PRESIDENT user via repository to approve the application and create an event
        User president = new User();
        president.setFullName("Club President");
        president.setEmail("president.test@mru.edu.in");
        president.setStudentId("MRU0001");
        president.setPasswordHash(passwordEncoder.encode("AdminPass@1234"));
        president.setRole(Role.PRESIDENT);
        president = userRepository.saveAndFlush(president);
        CustomUserDetails presidentPrincipal = new CustomUserDetails(president);

        mockMvc.perform(patch("/api/v1/membership-applications/" + appId + "/review")
                        .with(user(presidentPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVED\",\"reviewNotes\":\"Approved for technical track\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // 5. Student verifies confirmed membership (feeRequired=false)
        mockMvc.perform(get("/api/v1/members/me")
                        .header("Authorization", "Bearer " + studentJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feeRequired").value(false))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // 6. Admin creates an event, student registers individually, and admin exports CSV
        MvcResult evtRes = mockMvc.perform(post("/api/v1/events")
                        .with(user(presidentPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("title", "Qiskit Lab 2026"),
                                Map.entry("description", "Introductory quantum circuit workshop"),
                                Map.entry("eventDatetime", Instant.now().plus(7, ChronoUnit.DAYS).toString()),
                                Map.entry("venue", "MRU Innovation Lab"),
                                Map.entry("eligibility", "All MRU Students"),
                                Map.entry("registrationDeadline", Instant.now().plus(5, ChronoUnit.DAYS).toString()),
                                Map.entry("seatLimit", 60),
                                Map.entry("allowTeamRegistration", false),
                                Map.entry("minTeamSize", 1),
                                Map.entry("maxTeamSize", 1),
                                Map.entry("cancellationAllowed", true),
                                Map.entry("cancellationCutoffHours", 24)))))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode evtJson = objectMapper.readTree(evtRes.getResponse().getContentAsString()).path("data");
        long eventId = evtJson.path("id").asLong();

        mockMvc.perform(post("/api/v1/event-registrations/individual/" + eventId)
                        .header("Authorization", "Bearer " + studentJwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("REGISTERED"));

        mockMvc.perform(get("/api/v1/events/" + eventId + "/export")
                        .with(user(presidentPrincipal)))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Rohan Verma")));
    }
}
