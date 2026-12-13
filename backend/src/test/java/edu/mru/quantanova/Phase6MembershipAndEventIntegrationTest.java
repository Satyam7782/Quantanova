package edu.mru.quantanova;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import java.util.List;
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
class Phase6MembershipAndEventIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void membershipSubmissionDuplicateRejectionApprovalProfileSearchAndCsvExportWork() throws Exception {
        User admin = createUser("Phase6 Admin", "p6.admin@mru.edu.in", "MRU9001", "CSE", Role.PRESIDENT);
        CustomUserDetails adminPrincipal = new CustomUserDetails(admin);

        User s1 = createUser("Neha Sharma", "p6.neha@mru.edu.in", "MRU6101", "CSE", Role.STUDENT);
        User s2 = createUser("Arjun Nair", "p6.arjun@mru.edu.in", "MRU6102", "AI & ML", Role.STUDENT);

        // Submit application with separate skills & experience fields
        MvcResult app1Res = mockMvc.perform(post("/api/v1/membership-applications")
                        .with(user(new CustomUserDetails(s1)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("fullName", "Neha Sharma"),
                                Map.entry("universityEmail", "p6.neha@mru.edu.in"),
                                Map.entry("studentId", "MRU6101"),
                                Map.entry("department", "CSE"),
                                Map.entry("academicYear", "3rd Year"),
                                Map.entry("contactInfo", "+91-9111111111"),
                                Map.entry("areasOfInterest", "Quantum Algorithms"),
                                Map.entry("skills", "Python, Qiskit"),
                                Map.entry("experience", "Built Bell-state simulator"),
                                Map.entry("membershipCategory", "RESEARCH")))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.skills").value("Python, Qiskit"))
                .andReturn();

        long app1Id = objectMapper.readTree(app1Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Duplicate active application must be rejected -> 409
        mockMvc.perform(post("/api/v1/membership-applications")
                        .with(user(new CustomUserDetails(s1)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("fullName", "Neha Sharma"),
                                Map.entry("universityEmail", "p6.neha@mru.edu.in"),
                                Map.entry("studentId", "MRU6101"),
                                Map.entry("department", "CSE"),
                                Map.entry("academicYear", "3rd Year"),
                                Map.entry("contactInfo", "+91-9111111111"),
                                Map.entry("areasOfInterest", "Quantum Algorithms"),
                                Map.entry("skills", "Python"),
                                Map.entry("membershipCategory", "RESEARCH")))))
                .andExpect(status().isConflict());

        // Second student submits & gets REJECTED with remarks
        MvcResult app2Res = mockMvc.perform(post("/api/v1/membership-applications")
                        .with(user(new CustomUserDetails(s2)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("fullName", "Arjun Nair"),
                                Map.entry("universityEmail", "p6.arjun@mru.edu.in"),
                                Map.entry("studentId", "MRU6102"),
                                Map.entry("department", "AI & ML"),
                                Map.entry("academicYear", "2nd Year"),
                                Map.entry("contactInfo", "+91-9222222222"),
                                Map.entry("areasOfInterest", "Robotics"),
                                Map.entry("skills", "ROS2"),
                                Map.entry("experience", "None"),
                                Map.entry("membershipCategory", "TECHNICAL")))))
                .andExpect(status().isCreated())
                .andReturn();

        long app2Id = objectMapper.readTree(app2Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(patch("/api/v1/membership-applications/" + app2Id + "/review")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"REJECTED\",\"reviewNotes\":\"Incomplete domain justification\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"))
                .andExpect(jsonPath("$.data.reviewNotes").value("Incomplete domain justification"));

        // Approve Neha -> provisions Member (feeRequired=false) & promotes role to MEMBER
        mockMvc.perform(patch("/api/v1/membership-applications/" + app1Id + "/review")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"APPROVED\",\"reviewNotes\":\"Strong Qiskit research fit\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // Search & filter members + inspect full member profile
        MvcResult listRes = mockMvc.perform(get("/api/v1/members?q=MRU6101&status=ACTIVE&category=RESEARCH")
                        .with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andReturn();

        long memberId = objectMapper.readTree(listRes.getResponse().getContentAsString())
                .path("data").path("content").get(0).path("id").asLong();

        mockMvc.perform(get("/api/v1/members/" + memberId).with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.skills").value("Python, Qiskit"))
                .andExpect(jsonPath("$.data.reviewNotes").value("Strong Qiskit research fit"))
                .andExpect(jsonPath("$.data.member.feeRequired").value(false));

        // Update member status & export CSV (and confirm student cannot export CSV)
        mockMvc.perform(patch("/api/v1/members/" + memberId + "/status")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUSPENDED"));

        mockMvc.perform(get("/api/v1/admin/export/members").with(user(new CustomUserDetails(s2))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/export/members?status=SUSPENDED").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Neha Sharma")));
    }

    @Test
    void eventTeams6To7CapacityDeadlineCancellationAttendanceReportAndCsvWork() throws Exception {
        User eventAdmin = createUser("Event Lead", "p6.evadmin@mru.edu.in", "MRU9002", "CSE", Role.EVENT_ADMIN);
        CustomUserDetails adminPrincipal = new CustomUserDetails(eventAdmin);

        Instant now = Instant.now();

        // 1. Draft event hidden from public list, visible in /events/admin
        mockMvc.perform(post("/api/v1/events")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("title", "Internal Draft Sync"),
                                Map.entry("description", "Draft planning event"),
                                Map.entry("eventDatetime", now.plus(10, ChronoUnit.DAYS).toString()),
                                Map.entry("eventEndDatetime", now.plus(10, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS).toString()),
                                Map.entry("venue", "Seminar Hall B"),
                                Map.entry("eligibility", "Committee"),
                                Map.entry("registrationDeadline", now.plus(8, ChronoUnit.DAYS).toString()),
                                Map.entry("seatLimit", 50),
                                Map.entry("allowTeamRegistration", false),
                                Map.entry("minTeamSize", 1),
                                Map.entry("maxTeamSize", 1),
                                Map.entry("cancellationAllowed", true),
                                Map.entry("cancellationCutoffHours", 24),
                                Map.entry("eventStatus", "DRAFT")))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/events?size=100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].title", not(hasItem("Internal Draft Sync"))));

        mockMvc.perform(get("/api/v1/events/admin?status=DRAFT&size=100").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].title", hasItem("Internal Draft Sync")));

        mockMvc.perform(get("/api/v1/events/admin")
                        .param("status", "DRAFT")
                        .param("q", "Internal Draft Sync")
                        .with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].title", hasItem("Internal Draft Sync")))
                .andExpect(jsonPath("$.data.content[0].eventStatus").value("DRAFT"));

        // 2. Team event requiring 6-7 participants + 7 seats total for exact boundary check
        MvcResult teamEventRes = mockMvc.perform(post("/api/v1/events")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("title", "Quantum Hackathon 2026"),
                                Map.entry("description", "6-7 member national hackathon"),
                                Map.entry("posterUrl", "https://example.org/poster.png"),
                                Map.entry("eventDatetime", now.plus(6, ChronoUnit.DAYS).toString()),
                                Map.entry("eventEndDatetime", now.plus(6, ChronoUnit.DAYS).plus(8, ChronoUnit.HOURS).toString()),
                                Map.entry("venue", "MRU Auditorium"),
                                Map.entry("eligibility", "B.Tech & M.Tech"),
                                Map.entry("registrationDeadline", now.plus(5, ChronoUnit.DAYS).toString()),
                                Map.entry("seatLimit", 7),
                                Map.entry("allowTeamRegistration", true),
                                Map.entry("minTeamSize", 6),
                                Map.entry("maxTeamSize", 7),
                                Map.entry("cancellationAllowed", true),
                                Map.entry("cancellationCutoffHours", 12),
                                Map.entry("eventStatus", "UPCOMING"),
                                Map.entry("registrationStatus", "OPEN")))))
                .andExpect(status().isCreated())
                .andReturn();

        long eventId = objectMapper.readTree(teamEventRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Create 8 students to test min 6, max 7, and 8th blocked
        User[] teamStudents = new User[8];
        for (int i = 0; i < 8; i++) {
            teamStudents[i] = createUser(
                    "Participant " + i, "p6.team" + i + "@mru.edu.in", "MRU620" + i, "CSE", Role.STUDENT);
        }

        // Student 0 creates team -> status FORMING (1 member < 6)
        MvcResult teamRes = mockMvc.perform(post("/api/v1/teams")
                        .with(user(new CustomUserDetails(teamStudents[0])))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("eventId", eventId, "teamName", "Qubit Six"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("FORMING"))
                .andReturn();

        JsonNode teamNode = objectMapper.readTree(teamRes.getResponse().getContentAsString()).path("data");
        long teamId = teamNode.path("id").asLong();
        String teamCode = teamNode.path("teamCode").asText();

        // Students 1..4 join via code, Student 5 added by leader via Student ID -> 6th member confirms team!
        for (int i = 1; i <= 4; i++) {
            mockMvc.perform(post("/api/v1/teams/join")
                            .with(user(new CustomUserDetails(teamStudents[i])))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("teamCode", teamCode))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.status").value("FORMING"));
        }

        mockMvc.perform(post("/api/v1/teams/" + teamId + "/members")
                        .with(user(new CustomUserDetails(teamStudents[0])))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", "MRU6205"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.data.memberCount").value(6));

        // 7th member joins -> event becomes FULL (7 / 7)
        mockMvc.perform(post("/api/v1/teams/join")
                        .with(user(new CustomUserDetails(teamStudents[6])))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("teamCode", teamCode))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.memberCount").value(7));

        // 8th student cannot join team or register individually (REGISTRATION_CLOSED / EVENT_FULL)
        mockMvc.perform(post("/api/v1/teams/join")
                        .with(user(new CustomUserDetails(teamStudents[7])))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("teamCode", teamCode))))
                .andExpect(status().isUnprocessableEntity());

        // Student 6 cancels registration -> leaves team cleanly, event reopens to 6/7
        MvcResult myRegsRes = mockMvc.perform(get("/api/v1/event-registrations/me")
                        .with(user(new CustomUserDetails(teamStudents[6]))))
                .andExpect(status().isOk())
                .andReturn();
        long s6RegId = objectMapper.readTree(myRegsRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();

        mockMvc.perform(post("/api/v1/event-registrations/" + s6RegId + "/cancel")
                        .with(user(new CustomUserDetails(teamStudents[6]))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // Attendance report + bulk marking
        MvcResult partRes = mockMvc.perform(get("/api/v1/event-registrations/event/" + eventId)
                        .with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode parts = objectMapper.readTree(partRes.getResponse().getContentAsString()).path("data");
        List<Long> registeredIds = new java.util.ArrayList<>();
        for (JsonNode p : parts) {
            if ("REGISTERED".equals(p.path("status").asText())) {
                registeredIds.add(p.path("id").asLong());
            }
        }

        mockMvc.perform(patch("/api/v1/event-registrations/event/" + eventId + "/attendance/bulk")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "registrationIds", registeredIds,
                                "attendanceStatus", "PRESENT"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/event-registrations/event/" + eventId + "/report")
                        .with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.activeRegisteredCount").value(6))
                .andExpect(jsonPath("$.data.cancelledCount").value(1))
                .andExpect(jsonPath("$.data.presentCount").value(6))
                .andExpect(jsonPath("$.data.attendanceRatePercent").value(100.0));

        // CSV Export includes team participants
        mockMvc.perform(get("/api/v1/events/" + eventId + "/export").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Qubit Six")))
                .andExpect(content().string(containsString("PRESENT")));

        // Past deadline rejection check
        mockMvc.perform(put("/api/v1/events/" + eventId)
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("title", "Quantum Hackathon 2026"),
                                Map.entry("description", "6-7 member national hackathon"),
                                Map.entry("eventDatetime", now.plus(6, ChronoUnit.DAYS).toString()),
                                Map.entry("venue", "MRU Auditorium"),
                                Map.entry("eligibility", "B.Tech & M.Tech"),
                                Map.entry("registrationDeadline", now.minus(1, ChronoUnit.HOURS).toString()),
                                Map.entry("seatLimit", 50),
                                Map.entry("allowTeamRegistration", true),
                                Map.entry("minTeamSize", 6),
                                Map.entry("maxTeamSize", 7),
                                Map.entry("cancellationAllowed", true),
                                Map.entry("cancellationCutoffHours", 12)))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/event-registrations/individual/" + eventId)
                        .with(user(new CustomUserDetails(teamStudents[7]))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("DEADLINE_PASSED"));
    }

    private User createUser(String name, String email, String studentId, String dept, Role role) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setStudentId(studentId);
        u.setDepartment(dept);
        u.setAcademicYear("3rd Year");
        u.setPasswordHash(passwordEncoder.encode("Pass@1234"));
        u.setRole(role);
        u.setActive(true);
        return userRepository.saveAndFlush(u);
    }
}
