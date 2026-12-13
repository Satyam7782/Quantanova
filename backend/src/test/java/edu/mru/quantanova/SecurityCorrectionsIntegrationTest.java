package edu.mru.quantanova;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.auth.AuthDtos.LoginRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.PasswordRecoveryRequest;
import edu.mru.quantanova.dto.event.EventDtos.CreateTeamRequest;
import edu.mru.quantanova.dto.event.EventDtos.JoinTeamRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.ReviewApplicationRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.SubmitApplicationRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.UpdateMemberStatusRequest;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.MembershipApplication;
import edu.mru.quantanova.entity.Project;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.Team;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.entity.enums.TeamStatus;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.UnauthorizedException;
import edu.mru.quantanova.repository.AuditLogRepository;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.MemberRepository;
import edu.mru.quantanova.repository.PasswordResetTokenRepository;
import edu.mru.quantanova.repository.ProjectRepository;
import edu.mru.quantanova.repository.RefreshTokenRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.TeamMemberRepository;
import edu.mru.quantanova.repository.TeamRepository;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.AuthService;
import edu.mru.quantanova.service.EventService;
import edu.mru.quantanova.service.MembershipService;
import edu.mru.quantanova.service.PasswordRecoveryDeliveryService;
import edu.mru.quantanova.service.TeamService;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "app.storage.upload-dir=${java.io.tmpdir}/quantanova-p8-sec-uploads")
class SecurityCorrectionsIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private TechnologyDomainRepository domainRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private EventRepository eventRepository;
    @Autowired private TeamRepository teamRepository;
    @Autowired private TeamMemberRepository teamMemberRepository;
    @Autowired private EventRegistrationRepository registrationRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private MemberRepository memberRepository;
    @Autowired private SystemSettingRepository settingRepository;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private AuthService authService;
    @Autowired private EventService eventService;
    @Autowired private TeamService teamService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private edu.mru.quantanova.security.JwtTokenProvider jwtTokenProvider;

    @Test
    void projectPublicationBlocksDirectPublicIdAccessAndAllowsTechAdmin() throws Exception {
        TechnologyDomain domain = ensureDomain("quantum-corr-proj", "Quantum Security Domain");
        Project unpublished = new Project();
        unpublished.setDomain(domain);
        unpublished.setTitle("Hidden Draft Submission");
        unpublished.setSummary("Confidential draft");
        unpublished.setDetails("Internal student draft details");
        unpublished.setStatus(ProjectStatus.PROPOSED);
        unpublished.setLeadNames("Student Alpha");
        unpublished.setPublished(false);
        unpublished = projectRepository.saveAndFlush(unpublished);

        Project published = new Project();
        published.setDomain(domain);
        published.setTitle("Public Quantum Benchmark");
        published.setSummary("Published summary");
        published.setDetails("Public details");
        published.setStatus(ProjectStatus.PUBLISHED);
        published.setLeadNames("Student Beta");
        published.setPublished(true);
        published = projectRepository.saveAndFlush(published);

        User student = createUser("corr.proj.stu@mru.edu.in", "MRUC01", Role.STUDENT);
        User eventAdmin = createUser("corr.proj.evt@mru.edu.in", "MRUC02", Role.EVENT_ADMIN);
        User techAdmin = createUser("corr.proj.tech@mru.edu.in", "MRUC03", Role.TECHNICAL_ADMIN);

        // Anonymous, STUDENT, and EVENT_ADMIN cannot fetch unpublished project by ID or list
        mockMvc.perform(get("/api/v1/projects/" + unpublished.getId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/projects/" + unpublished.getId()).with(user(new CustomUserDetails(student))))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/projects/" + unpublished.getId()).with(user(new CustomUserDetails(eventAdmin))))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/projects/" + published.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("Public Quantum Benchmark"));

        // TECHNICAL_ADMIN retrieves unpublished project by ID & /admin list
        mockMvc.perform(get("/api/v1/projects/" + unpublished.getId()).with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("Hidden Draft Submission"));
        mockMvc.perform(get("/api/v1/projects/admin").with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].title", hasItem("Hidden Draft Submission")));
    }

    @Test
    void eventVisibilityEnforcesDraftProtectionAcrossAllStatuses() throws Exception {
        User eventAdmin = createUser("corr.evt.admin@mru.edu.in", "MRUC04", Role.EVENT_ADMIN);
        User student = createUser("corr.evt.stu@mru.edu.in", "MRUC05", Role.STUDENT);

        createEvent(eventAdmin, "Draft Quantum Workshop", "corr-draft-workshop", EventStatus.DRAFT);
        createEvent(eventAdmin, "Upcoming Quantum Lab", "corr-upcoming-lab", EventStatus.UPCOMING);
        createEvent(eventAdmin, "Completed Quantum Talks", "corr-completed-talks", EventStatus.COMPLETED);
        createEvent(eventAdmin, "Cancelled Quantum Clinic", "corr-cancelled-clinic", EventStatus.CANCELLED);

        // Public list shows upcoming, completed, cancelled — NEVER draft
        mockMvc.perform(get("/api/v1/events?size=50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].slug", hasItem("corr-upcoming-lab")))
                .andExpect(jsonPath("$.data.content[*].slug", hasItem("corr-completed-talks")))
                .andExpect(jsonPath("$.data.content[*].slug", hasItem("corr-cancelled-clinic")))
                .andExpect(jsonPath("$.data.content[*].slug", not(hasItem("corr-draft-workshop"))));

        // Direct slug access to DRAFT blocked for anonymous & student -> 404
        mockMvc.perform(get("/api/v1/events/corr-draft-workshop")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/events/corr-draft-workshop").with(user(new CustomUserDetails(student))))
                .andExpect(status().isNotFound());

        // Public direct slug access allowed for published upcoming/completed/cancelled
        mockMvc.perform(get("/api/v1/events/corr-upcoming-lab")).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/events/corr-completed-talks")).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/events/corr-cancelled-clinic")).andExpect(status().isOk());

        // Admins retrieve DRAFT both via /admin and direct slug
        mockMvc.perform(get("/api/v1/events/corr-draft-workshop").with(user(new CustomUserDetails(eventAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventStatus").value("DRAFT"));
        mockMvc.perform(get("/api/v1/events/admin?size=50").with(user(new CustomUserDetails(eventAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].slug", hasItem("corr-draft-workshop")));
    }

    @Test
    void passwordRecoverySupportsApprovedDeliveryAdminAssistAndPreventsEnumeration() throws Exception {
        User superAdmin = createUser("corr.rec.admin@mru.edu.in", "MRUC06", Role.SUPER_ADMIN);
        User student = createUser("corr.rec.stu@mru.edu.in", "MRUC07", Role.STUDENT);

        // Enumeration resistance: unknown vs existing email produce identical HTTP 200 payload
        MvcResult unknownRes = mockMvc.perform(post("/api/v1/auth/recovery-request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"missing.person@mru.edu.in\"}"))
                .andExpect(status().isOk())
                .andReturn();
        MvcResult knownRes = mockMvc.perform(post("/api/v1/auth/recovery-request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"corr.rec.stu@mru.edu.in\"}"))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals(
                objectMapper.readTree(unknownRes.getResponse().getContentAsString()).path("message").asText(),
                objectMapper.readTree(knownRes.getResponse().getContentAsString()).path("message").asText());

        // Student cannot issue admin-assisted recovery token -> 403
        mockMvc.perform(post("/api/v1/users/" + student.getId() + "/recovery-token")
                        .with(user(new CustomUserDetails(student))))
                .andExpect(status().isForbidden());

        // SUPER_ADMIN issues admin-assisted token; DB stores hash only
        MvcResult assistRes = mockMvc.perform(post("/api/v1/users/" + student.getId() + "/recovery-token")
                        .with(user(new CustomUserDetails(superAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.recoveryToken").isNotEmpty())
                .andReturn();
        String assistedToken = objectMapper.readTree(assistRes.getResponse().getContentAsString())
                .path("data").path("recoveryToken").asText();
        assertTrue(resetTokenRepository.findByTokenHash(assistedToken).isEmpty(), "Raw token must NOT be persisted in DB");

        // Reset password succeeds once, invalidates token replay, and new password authenticates
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", assistedToken,
                                "newPassword", "Recovered@2026"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", assistedToken,
                                "newPassword", "Another@2026"))))
                .andExpect(status().isUnprocessableEntity());

        // Old password must no longer authenticate after reset
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"corr.rec.stu@mru.edu.in\",\"password\":\"Pass@1234\"}"))
                .andExpect(status().isUnauthorized());

        authService.login(new LoginRequest("corr.rec.stu@mru.edu.in", "Recovered@2026"));

        // Submitting /auth/recovery-request while SMTP is disabled must NOT invalidate an active assisted token
        MvcResult assistTwoRes = mockMvc.perform(post("/api/v1/users/" + student.getId() + "/recovery-token")
                        .with(user(new CustomUserDetails(superAdmin))))
                .andExpect(status().isCreated())
                .andReturn();
        String activeAssistedToken = objectMapper.readTree(assistTwoRes.getResponse().getContentAsString())
                .path("data").path("recoveryToken").asText();

        mockMvc.perform(post("/api/v1/auth/recovery-request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"corr.rec.stu@mru.edu.in\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", activeAssistedToken,
                                "newPassword", "StillValid@2026"))))
                .andExpect(status().isOk());

        // Arbitrary unknown token is rejected
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", "arbitrary-nonexistent-token-xyz",
                                "newPassword", "Invalid@2026"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_RESET_TOKEN"));

        // Approved delivery channel hook receives raw token while DB retains hash only and completes reset
        Object targetService = org.springframework.test.util.AopTestUtils.getTargetObject(authService);
        Object originalDelivery = org.springframework.test.util.ReflectionTestUtils.getField(targetService, "recoveryDeliveryService");
        AtomicReference<String> deliveredToken = new AtomicReference<>();
        PasswordRecoveryDeliveryService mockDelivery = (u, raw, exp) -> {
            deliveredToken.set(raw);
            return true;
        };
        try {
            org.springframework.test.util.ReflectionTestUtils.setField(targetService, "recoveryDeliveryService", mockDelivery);
            authService.requestPasswordRecovery(new PasswordRecoveryRequest("corr.rec.stu@mru.edu.in"));
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(targetService, "recoveryDeliveryService", originalDelivery);
        }
        assertTrue(deliveredToken.get() != null && !deliveredToken.get().isBlank());

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", deliveredToken.get(),
                                "newPassword", "MailDelivered@2026"))))
                .andExpect(status().isOk());
        authService.login(new LoginRequest("corr.rec.stu@mru.edu.in", "MailDelivered@2026"));
    }

    @Test
    void refreshTokenRotationPreventsSimultaneousRaceAndDetectsReplay() throws Exception {
        createUser("corr.refresh@mru.edu.in", "MRUC08", Role.STUDENT);
        AuthService.AuthSessionResult session = authService.login(new LoginRequest("corr.refresh@mru.edu.in", "Pass@1234"));
        String sharedRawToken = session.rawRefreshToken();

        int threads = 4;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger failures = new AtomicInteger();
        AtomicReference<String> rotatedToken = new AtomicReference<>();

        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                ready.countDown();
                go.await();
                try {
                    AuthService.AuthSessionResult rotated = authService.refresh(sharedRawToken);
                    successes.incrementAndGet();
                    rotatedToken.set(rotated.rawRefreshToken());
                } catch (UnauthorizedException ex) {
                    failures.incrementAndGet();
                }
                return null;
            }));
        }

        ready.await();
        go.countDown();
        for (Future<?> f : futures) {
            f.get();
        }
        pool.shutdown();

        assertEquals(1, successes.get(), "Exactly one simultaneous refresh call may succeed");
        assertEquals(threads - 1, failures.get());

        // Explicitly replay the revoked initial token -> must revoke descendant rotated token too!
        assertThrows(UnauthorizedException.class, () -> authService.refresh(sharedRawToken));
        assertThrows(UnauthorizedException.class, () -> authService.refresh(rotatedToken.get()),
                "Replay detection must revoke active sessions for the compromised user");
    }

    @Test
    void teamLeaderCancellationTransfersLeadershipHandlesEmptyTeamAndConcurrentJoins() throws Exception {
        User admin = createUser("corr.team.admin@mru.edu.in", "MRUC09", Role.EVENT_ADMIN);
        User leader = createUser("corr.team.leader@mru.edu.in", "MRUC10", Role.STUDENT);
        User memberB = createUser("corr.team.b@mru.edu.in", "MRUC11", Role.STUDENT);
        User memberC = createUser("corr.team.c@mru.edu.in", "MRUC12", Role.STUDENT);

        Event event = createTeamEvent(admin, "Concurrent Team Hackathon", "corr-team-hack", 5, 2, 3);
        var teamDto = teamService.createTeam(leader.getId(), new CreateTeamRequest(event.getId(), "Alpha Squad"));
        teamService.joinTeam(memberB.getId(), new JoinTeamRequest(teamDto.teamCode()));
        teamService.joinTeam(memberC.getId(), new JoinTeamRequest(teamDto.teamCode()));

        // Leader cancels -> deterministic transfer to earliest remaining member (memberB)
        long leaderRegId = registrationRepository.findByEventIdAndUserId(event.getId(), leader.getId())
                .orElseThrow().getId();
        eventService.cancelRegistration(leader.getId(), false, leaderRegId);

        Team afterLeaderLeave = teamRepository.findById(teamDto.id()).orElseThrow();
        assertEquals(memberB.getId(), afterLeaderLeave.getLeaderUser().getId());
        assertEquals(TeamStatus.CONFIRMED, afterLeaderLeave.getStatus());

        // Old leader can no longer add members -> 403
        User outsider = createUser("corr.team.out@mru.edu.in", "MRUC13", Role.STUDENT);
        mockMvc.perform(post("/api/v1/teams/" + teamDto.id() + "/members")
                        .with(user(new CustomUserDetails(leader)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"MRUC13\"}"))
                .andExpect(status().isForbidden());

        // Remaining memberC cancels -> size drops below minTeamSize(2) -> FORMING
        long cRegId = registrationRepository.findByEventIdAndUserId(event.getId(), memberC.getId())
                .orElseThrow().getId();
        eventService.cancelRegistration(memberC.getId(), false, cRegId);
        assertEquals(TeamStatus.FORMING, teamRepository.findById(teamDto.id()).orElseThrow().getStatus());

        // Last memberB cancels -> empty team becomes CANCELLED
        long bRegId = registrationRepository.findByEventIdAndUserId(event.getId(), memberB.getId())
                .orElseThrow().getId();
        eventService.cancelRegistration(memberB.getId(), false, bRegId);
        assertEquals(TeamStatus.CANCELLED, teamRepository.findById(teamDto.id()).orElseThrow().getStatus());

        // Concurrent team joins on a maxTeamSize=2 team: 4 threads race -> max 2 members (leader + 1 joiner)
        Event tightEvent = createTeamEvent(admin, "Tight Capacity Team Event", "corr-tight-team", 10, 1, 2);
        var tightTeam = teamService.createTeam(leader.getId(), new CreateTeamRequest(tightEvent.getId(), "Race Squad"));

        User r1 = createUser("corr.race1@mru.edu.in", "MRUC14", Role.STUDENT);
        User r2 = createUser("corr.race2@mru.edu.in", "MRUC15", Role.STUDENT);
        User r3 = createUser("corr.race3@mru.edu.in", "MRUC16", Role.STUDENT);
        List<User> racers = List.of(r1, r2, r3);

        ExecutorService pool = Executors.newFixedThreadPool(racers.size());
        CountDownLatch ready = new CountDownLatch(racers.size());
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger joined = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();

        List<Future<?>> futures = new ArrayList<>();
        for (User racer : racers) {
            futures.add(pool.submit(() -> {
                ready.countDown();
                go.await();
                try {
                    teamService.joinTeam(racer.getId(), new JoinTeamRequest(tightTeam.teamCode()));
                    joined.incrementAndGet();
                } catch (BusinessRuleException ex) {
                    rejected.incrementAndGet();
                }
                return null;
            }));
        }
        ready.await();
        go.countDown();
        for (Future<?> f : futures) {
            f.get();
        }
        pool.shutdown();

        assertEquals(1, joined.get(), "Max team size=2 allows only 1 additional joiner alongside leader");
        assertEquals(2, rejected.get());
        assertEquals(2L, teamMemberRepository.countByTeamId(tightTeam.id()));
    }

    @Test
    void membershipFeeSafetyBlocksUnapprovedToggleAndPreventsUnpaidActivation() throws Exception {
        User superAdmin = createUser("corr.fee.admin@mru.edu.in", "MRUC17", Role.SUPER_ADMIN);
        User applicant = createUser("corr.fee.stu@mru.edu.in", "MRUC18", Role.STUDENT);

        SystemSetting setting = settingRepository.findById("membership_fee_enabled").orElseGet(() -> {
            SystemSetting s = new SystemSetting();
            s.setSettingKey("membership_fee_enabled");
            s.setSettingValue("false");
            return settingRepository.saveAndFlush(s);
        });

        // Admin cannot flip membership_fee_enabled to true without server-level approval env flag
        mockMvc.perform(put("/api/v1/admin/settings/membership_fee_enabled")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settingValue\":\"true\"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("FEE_POLICY_NOT_APPROVED"));

        // Simulate future approved policy active in settings -> unpaid approval must stay PENDING_PAYMENT, not ACTIVE
        String previous = setting.getSettingValue();
        setting.setSettingValue("true");
        settingRepository.saveAndFlush(setting);

        try {
            var appDto = membershipService.submitApplication(applicant.getId(), new SubmitApplicationRequest(
                    "Fee Guard Applicant", "corr.fee.stu@mru.edu.in", "MRUC18",
                    "CSE", "2nd Year", "9999999999", "AI", "Java", "Club starter", null, MembershipCategory.GENERAL));

            membershipService.reviewApplication(superAdmin.getId(), appDto.id(),
                    new ReviewApplicationRequest(ApplicationStatus.APPROVED, "Pending fee clearance"));

            Member member = memberRepository.findByUserId(applicant.getId()).orElseThrow();
            assertEquals(MemberStatus.PENDING_PAYMENT, member.getStatus());
            assertTrue(member.isFeeRequired());
            assertFalse(member.isFeePaid());
            assertEquals(Role.STUDENT, userRepository.findById(applicant.getId()).orElseThrow().getRole(),
                    "Unpaid membership must not escalate user to MEMBER while fee enforcement is enabled");

            BusinessRuleException activateEx = assertThrows(BusinessRuleException.class,
                    () -> membershipService.updateMemberStatus(superAdmin.getId(), member.getId(),
                            new UpdateMemberStatusRequest(MemberStatus.ACTIVE)));
            assertEquals("FEE_PAYMENT_REQUIRED", activateEx.getCode());
        } finally {
            setting.setSettingValue(previous);
            settingRepository.saveAndFlush(setting);
        }
    }

    @Test
    void uploadSecurityBlocksPolyglotsDecodesImagesAndSetsSandboxDeliveryHeaders() throws Exception {
        User techAdmin = createUser("corr.up.tech@mru.edu.in", "MRUC19", Role.TECHNICAL_ADMIN);
        User mediaAdmin = createUser("corr.up.media@mru.edu.in", "MRUC20", Role.MEDIA_ADMIN);

        // 1. Truncated/fake PNG header without real image structure is rejected (INVALID_IMAGE_PAYLOAD)
        byte[] fakePng = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D};
        mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "fake.png", "image/png", fakePng))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isUnprocessableEntity());

        // 2. Polyglot PDF containing embedded <script> tag is rejected (MALICIOUS_FILE_CONTENT)
        byte[] polyglotPdf = "%PDF-1.7\n1 0 obj << /S /JavaScript >>\n<script>alert(1)</script>"
                .getBytes(StandardCharsets.UTF_8);
        mockMvc.perform(multipart("/api/v1/uploads/resources")
                        .file(new MockMultipartFile("file", "bad.pdf", "application/pdf", polyglotPdf))
                        .with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("MALICIOUS_FILE_CONTENT"));

        // 3. Valid PDF serves with Content-Security-Policy sandbox + attachment disposition
        MockMultipartFile cleanPdf = new MockMultipartFile(
                "file", "clean.pdf", "application/pdf", "%PDF-1.7\n%clean sample\n%%EOF".getBytes(StandardCharsets.UTF_8));
        MvcResult pdfUpload = mockMvc.perform(multipart("/api/v1/uploads/resources")
                        .file(cleanPdf)
                        .with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode pdfJson = objectMapper.readTree(pdfUpload.getResponse().getContentAsString());
        String pdfUrl = pdfJson.path("data").path("url").asText();

        // Unlinked resources/ files require authorized retrieval and strict no-store privacy headers
        mockMvc.perform(get(pdfUrl))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get(pdfUrl).with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Content-Security-Policy", "default-src 'none'; sandbox"))
                .andExpect(header().string("Content-Disposition", containsString("attachment")));

        // 4. Direct path-traversal / non-UUID filenames blocked -> 404
        mockMvc.perform(get("/api/v1/uploads/files/resources/arbitrary-name.pdf"))
                .andExpect(status().isNotFound());

        // 5. Real JPEG (including image/jpg alias), PNG, WebP gallery uploads + retrieval + >5MB & invalid checks
        java.awt.image.BufferedImage img = new java.awt.image.BufferedImage(2, 2, java.awt.image.BufferedImage.TYPE_INT_RGB);
        java.io.ByteArrayOutputStream jpgOut = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(img, "jpg", jpgOut);
        MvcResult jpgUpload = mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "photo.jpg", "image/jpg", jpgOut.toByteArray()))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.contentType").value("image/jpeg"))
                .andReturn();
        String jpgUrl = objectMapper.readTree(jpgUpload.getResponse().getContentAsString()).path("data").path("url").asText();
        mockMvc.perform(get(jpgUrl)).andExpect(status().isOk()).andExpect(header().string("Content-Type", "image/jpeg"));

        java.io.ByteArrayOutputStream pngOut = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(img, "png", pngOut);
        MvcResult pngUpload = mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "photo.png", "image/png", pngOut.toByteArray()))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andReturn();
        String pngUrl = objectMapper.readTree(pngUpload.getResponse().getContentAsString()).path("data").path("url").asText();
        mockMvc.perform(get(pngUrl)).andExpect(status().isOk()).andExpect(header().string("Content-Type", "image/png"));

        byte[] minimalWebp = new byte[]{
                'R', 'I', 'F', 'F', 24, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' ', 12, 0, 0, 0,
                0x10, 0, 0, (byte) 0x9d, 0x01, 0x2a, 1, 0, 1, 0, 0, 0
        };
        MvcResult webpUpload = mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "photo.webp", "image/webp", minimalWebp))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.contentType").value("image/webp"))
                .andReturn();
        String webpUrl = objectMapper.readTree(webpUpload.getResponse().getContentAsString()).path("data").path("url").asText();
        mockMvc.perform(get(webpUrl)).andExpect(status().isOk()).andExpect(header().string("Content-Type", "image/webp"));

        // 6 MB valid JPEG succeeds cleanly now that image cap is 100 MB
        byte[] sixMbJpg = new byte[6 * 1024 * 1024];
        System.arraycopy(jpgOut.toByteArray(), 0, sixMbJpg, 0, Math.min(jpgOut.size(), sixMbJpg.length));
        mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "sixmb.jpg", "image/jpeg", sixMbJpg))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.contentType").value("image/jpeg"));

        // Valid MP4 & WebM videos in gallery succeed (<= 500 MB) and serve cleanly
        byte[] minimalMp4 = new byte[]{0x00, 0x00, 0x00, 0x18, 'f', 't', 'y', 'p', 'm', 'p', '4', '2', 0, 0, 0, 0};
        MvcResult mp4Upload = mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "clip.mp4", "video/mp4", minimalMp4))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.contentType").value("video/mp4"))
                .andReturn();
        String mp4Url = objectMapper.readTree(mp4Upload.getResponse().getContentAsString()).path("data").path("url").asText();
        mockMvc.perform(get(mp4Url))
                .andExpect(status().isOk())
                .andExpect(header().string("Accept-Ranges", "bytes"))
                .andExpect(header().string("Content-Type", "video/mp4"));

        // Range request returns HTTP 206 Partial Content for video streaming/seeking
        mockMvc.perform(get(mp4Url).header("Range", "bytes=0-3"))
                .andExpect(status().isPartialContent())
                .andExpect(header().string("Accept-Ranges", "bytes"))
                .andExpect(header().string("Content-Range", containsString("bytes 0-3/" + minimalMp4.length)));

        // Out-of-bounds Range header fails cleanly with 416 Range Not Satisfiable
        mockMvc.perform(get(mp4Url).header("Range", "bytes=99999-100000"))
                .andExpect(status().isRequestedRangeNotSatisfiable());

        // Cross-origin CSRF helper endpoint issues both XSRF-TOKEN cookie and JSON token
        mockMvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.headerName").value("X-XSRF-TOKEN"));

        byte[] minimalWebm = new byte[]{0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 0x01, 0x00, 0x00, 0x00};
        mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "clip.webm", "video/webm", minimalWebm))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.contentType").value("video/webm"));

        // Decompression-bomb PNG header (20000x20000 claimed) is rejected before pixel decoding
        byte[] bombPng = new byte[]{
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
                0x00, 0x00, 0x00, 0x0D, 'I', 'H', 'D', 'R',
                0x00, 0x00, 0x4E, 0x20, // width = 20000
                0x00, 0x00, 0x4E, 0x20, // height = 20000
                8, 6, 0, 0, 0, 0x00, 0x00, 0x00, 0x00
        };
        mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "bomb.png", "image/png", bombPng))
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_IMAGE_DIMENSIONS"));

        // Verify 101 MB image, 501 MB video limit enforcement, and failed-write cleanup without 500 MB heap allocation
        java.nio.file.Path isolatedDir = java.nio.file.Files.createTempDirectory("qn-storage-limit-test");
        try {
            var storage = new edu.mru.quantanova.service.LocalDiskStorageService(isolatedDir.toString(), 100L, 10L, 500L, 0L);

            MockMultipartFile over100MbImg = new MockMultipartFile("file", "huge.jpg", "image/jpeg", jpgOut.toByteArray()) {
                @Override
                public long getSize() {
                    return 101L * 1024L * 1024L;
                }
            };
            BusinessRuleException imgEx = assertThrows(BusinessRuleException.class, () -> storage.store("gallery", over100MbImg));
            assertEquals("FILE_TOO_LARGE", imgEx.getCode());
            assertTrue(imgEx.getMessage().contains("100 MB"));

            MockMultipartFile over500MbVid = new MockMultipartFile("file", "huge.mp4", "video/mp4", minimalMp4) {
                @Override
                public long getSize() {
                    return 501L * 1024L * 1024L;
                }
            };
            BusinessRuleException vidEx = assertThrows(BusinessRuleException.class, () -> storage.store("gallery", over500MbVid));
            assertEquals("FILE_TOO_LARGE", vidEx.getCode());
            assertTrue(vidEx.getMessage().contains("500 MB"));

            // Simulate stream failure mid-write -> zero .part or final files remain on disk
            MockMultipartFile failingStreamVid = new MockMultipartFile("file", "broken.mp4", "video/mp4", minimalMp4) {
                private int calls = 0;
                @Override
                public java.io.InputStream getInputStream() throws java.io.IOException {
                    calls++;
                    if (calls == 1) {
                        return new java.io.ByteArrayInputStream(minimalMp4);
                    }
                    return new java.io.InputStream() {
                        @Override
                        public int read() throws java.io.IOException {
                            throw new java.io.IOException("Simulated client disconnect");
                        }
                    };
                }
            };
            BusinessRuleException ioEx = assertThrows(BusinessRuleException.class, () -> storage.store("gallery", failingStreamVid));
            assertEquals("STORAGE_WRITE_FAILED", ioEx.getCode());
            try (var files = java.nio.file.Files.list(isolatedDir.resolve("gallery"))) {
                assertEquals(0L, files.count(), "Failed upload must clean up temporary .part and destination files");
            }
        } finally {
            org.springframework.util.FileSystemUtils.deleteRecursively(isolatedDir);
        }

        // Unauthorized role (TECHNICAL_ADMIN lacks GALLERY_MANAGE) and anonymous rejected
        mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "photo.png", "image/png", pngOut.toByteArray()))
                        .with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isForbidden());
        mockMvc.perform(multipart("/api/v1/uploads/gallery")
                        .file(new MockMultipartFile("file", "photo.png", "image/png", pngOut.toByteArray())))
                .andExpect(status().isUnauthorized());

        // GlobalExceptionHandler maps MaxUploadSizeExceededException cleanly to 413 FILE_TOO_LARGE
        var maxExRes = new edu.mru.quantanova.exception.GlobalExceptionHandler()
                .handleMaxUploadSize(new org.springframework.web.multipart.MaxUploadSizeExceededException(500L * 1024 * 1024));
        assertEquals(413, maxExRes.getStatusCode().value());
        assertEquals("FILE_TOO_LARGE", maxExRes.getBody().code());
    }

    private TechnologyDomain ensureDomain(String slug, String name) {
        return domainRepository.findBySlug(slug).orElseGet(() -> {
            TechnologyDomain d = new TechnologyDomain();
            d.setSlug(slug);
            d.setName(name);
            d.setTagline("Tagline");
            d.setIntroduction("Intro");
            d.setLearningOpportunities("Labs");
            d.setActivities("Workshops");
            d.setDisplayOrder(1);
            d.setActive(true);
            return domainRepository.saveAndFlush(d);
        });
    }

    private Event createEvent(User creator, String title, String slug, EventStatus status) {
        Event e = new Event();
        e.setTitle(title);
        e.setSlug(slug);
        e.setDescription("Event description");
        e.setVenue("MRU Seminar Hall");
        e.setEligibility("All Students");
        e.setEventDatetime(Instant.now().plus(7, ChronoUnit.DAYS));
        e.setRegistrationDeadline(Instant.now().plus(5, ChronoUnit.DAYS));
        e.setSeatLimit(50);
        e.setEventStatus(status);
        e.setCreatedBy(creator);
        return eventRepository.saveAndFlush(e);
    }

    private Event createTeamEvent(User creator, String title, String slug, int seats, int minSize, int maxSize) {
        Event e = new Event();
        e.setTitle(title);
        e.setSlug(slug);
        e.setDescription("Team hackathon");
        e.setVenue("Innovation Lab");
        e.setEligibility("All MRU Students");
        e.setEventDatetime(Instant.now().plus(10, ChronoUnit.DAYS));
        e.setRegistrationDeadline(Instant.now().plus(8, ChronoUnit.DAYS));
        e.setSeatLimit(seats);
        e.setAllowTeamRegistration(true);
        e.setMinTeamSize(minSize);
        e.setMaxTeamSize(maxSize);
        e.setEventStatus(EventStatus.UPCOMING);
        e.setCreatedBy(creator);
        return eventRepository.saveAndFlush(e);
    }

    private User createUser(String email, String studentId, Role role) {
        User u = new User();
        u.setFullName("Test User");
        u.setEmail(email);
        u.setStudentId(studentId);
        u.setDepartment("CSE");
        u.setAcademicYear("2nd Year");
        u.setPasswordHash(passwordEncoder.encode("Pass@1234"));
        u.setRole(role);
        u.setActive(true);
        return userRepository.saveAndFlush(u);
    }
}
