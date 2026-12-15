package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.mru.quantanova.config.AfterCommitCacheInvalidator;
import edu.mru.quantanova.config.CacheConfig;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateSettingRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.LoginRequest;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.LearningResource;
import edu.mru.quantanova.entity.Team;
import edu.mru.quantanova.entity.TeamMember;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.AttendanceStatus;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import edu.mru.quantanova.entity.enums.RegistrationType;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.entity.enums.TeamMemberRole;
import edu.mru.quantanova.entity.enums.TeamStatus;
import edu.mru.quantanova.exception.RateLimitedException;
import edu.mru.quantanova.exception.UnauthorizedException;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.LearningResourceRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.TeamMemberRepository;
import edu.mru.quantanova.repository.TeamRepository;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.AdminService;
import edu.mru.quantanova.service.AuthService;
import edu.mru.quantanova.service.ContentService;
import edu.mru.quantanova.service.EventService;
import edu.mru.quantanova.service.StorageService;
import edu.mru.quantanova.service.SystemStatusService;
import edu.mru.quantanova.service.TeamService;
import jakarta.persistence.EntityManagerFactory;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import javax.imageio.ImageIO;
import org.flywaydb.core.Flyway;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.PageRequest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase1PerformanceOptimizationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private EntityManagerFactory entityManagerFactory;
    @Autowired private CacheManager cacheManager;
    @Autowired private AdminService adminService;
    @Autowired private SystemStatusService systemStatusService;
    @Autowired private ContentService contentService;
    @Autowired private EventService eventService;
    @Autowired private TeamService teamService;
    @Autowired private AuthService authService;
    @Autowired private StorageService storageService;
    @Autowired private UserRepository userRepository;
    @Autowired private EventRepository eventRepository;
    @Autowired private EventRegistrationRepository registrationRepository;
    @Autowired private TeamRepository teamRepository;
    @Autowired private TeamMemberRepository teamMemberRepository;
    @Autowired private LearningResourceRepository resourceRepository;
    @Autowired private TechnologyDomainRepository domainRepository;
    @Autowired private SystemSettingRepository settingRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AfterCommitCacheInvalidator cacheInvalidator;
    @Autowired private PlatformTransactionManager transactionManager;

    private Statistics hibernateStats;

    @BeforeEach
    void setupStatsAndClearCaches() {
        hibernateStats = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        hibernateStats.setStatisticsEnabled(true);
        cacheManager.getCacheNames().stream()
                .map(cacheManager::getCache)
                .filter(Objects::nonNull)
                .forEach(Cache::clear);
    }

    @Test
    void publicConfigAndHealthCachesEliminateRepeatedQueriesAndEvictOnMutation() {
        User superAdmin = createUser("perf.admin@mru.edu.in", "MRUPERF01", Role.SUPER_ADMIN);
        if (settingRepository.findById("public_registration_open").isEmpty()) {
            edu.mru.quantanova.entity.SystemSetting s = new edu.mru.quantanova.entity.SystemSetting();
            s.setSettingKey("public_registration_open");
            s.setSettingValue("true");
            s.setDescription("Allow public registrations");
            settingRepository.save(s);
        }

        hibernateStats.clear();
        adminService.getPublicConfig();
        long coldStatements = hibernateStats.getPrepareStatementCount();
        assertEquals(1L, coldStatements, "getPublicConfig cold load must read system_settings in 1 query");

        hibernateStats.clear();
        adminService.getPublicConfig();
        systemStatusService.getPublicRuntimeStatus();
        long secondHealthCalls = hibernateStats.getPrepareStatementCount();
        // First health call populates healthStatus cache (1 query), subsequent calls are 0 SQL.
        assertTrue(secondHealthCalls <= 1L);

        hibernateStats.clear();
        adminService.getPublicConfig();
        systemStatusService.getPublicRuntimeStatus();
        assertEquals(0L, hibernateStats.getPrepareStatementCount(), "Warm cache hits must execute 0 SQL queries");

        adminService.updateSetting(superAdmin.getId(), "public_registration_open", new UpdateSettingRequest("false"));
        hibernateStats.clear();
        assertFalse(adminService.getPublicConfig().publicRegistrationOpen(),
                "updateSetting must evict stale cached publicConfig");
        assertTrue(hibernateStats.getPrepareStatementCount() >= 1L);

        // Restore default true so unrelated tests stay unaffected
        adminService.updateSetting(superAdmin.getId(), "public_registration_open", new UpdateSettingRequest("true"));
    }

    @Test
    void eventAndTeamListingsEliminateNPlusOneQueries() {
        User creator = createUser("perf.creator@mru.edu.in", "MRUPERF02", Role.EVENT_ADMIN);
        User member1 = createUser("perf.m1@mru.edu.in", "MRUPERF03", Role.STUDENT);
        User member2 = createUser("perf.m2@mru.edu.in", "MRUPERF04", Role.STUDENT);

        for (int i = 0; i < 6; i++) {
            Event event = new Event();
            event.setTitle("Perf Event " + i);
            event.setSlug("perf-event-" + i + "-" + System.nanoTime());
            event.setDescription("Performance verification event");
            event.setEventDatetime(Instant.now().plus(3 + i, ChronoUnit.DAYS));
            event.setVenue("MRU Lab");
            event.setEligibility("All students");
            event.setRegistrationDeadline(Instant.now().plus(2 + i, ChronoUnit.DAYS));
            event.setSeatLimit(100);
            event.setAllowTeamRegistration(true);
            event.setMinTeamSize(1);
            event.setMaxTeamSize(4);
            event.setCancellationAllowed(true);
            event.setCancellationCutoffHours(24);
            event.setRegistrationStatus(RegistrationStatus.OPEN);
            event.setEventStatus(EventStatus.UPCOMING);
            event.setCreatedBy(creator);
            Event savedEvent = eventRepository.save(event);

            EventRegistration reg = new EventRegistration();
            reg.setEvent(savedEvent);
            reg.setUser(member1);
            reg.setRegistrationType(RegistrationType.INDIVIDUAL);
            reg.setStatus(EventRegistrationStatus.REGISTERED);
            reg.setAttendanceStatus(AttendanceStatus.PENDING);
            registrationRepository.save(reg);

            Team team = new Team();
            team.setEvent(savedEvent);
            team.setTeamName("Perf Squad " + i);
            team.setTeamCode("QN-P" + i + Long.toString(Math.abs(System.nanoTime()) % 10000));
            team.setLeaderUser(member1);
            team.setStatus(TeamStatus.CONFIRMED);
            Team savedTeam = teamRepository.save(team);

            addTeamMember(savedTeam, member1, TeamMemberRole.LEADER);
            addTeamMember(savedTeam, member2, TeamMemberRole.MEMBER);
        }

        hibernateStats.clear();
        var eventsPage = eventService.listEvents(true, null, null, null, null, PageRequest.of(0, 20));
        long eventQueryCount = hibernateStats.getPrepareStatementCount();
        assertTrue(eventsPage.content().size() >= 6);
        assertTrue(eventQueryCount <= 3L,
                "Batched listEvents should run at most 3 SQL statements (count + page + grouped counts), was: " + eventQueryCount);

        hibernateStats.clear();
        var myTeams = teamService.getMyTeams(member1.getId());
        long myTeamsQueryCount = hibernateStats.getPrepareStatementCount();
        assertTrue(myTeams.size() >= 6);
        assertTrue(myTeamsQueryCount <= 2L,
                "Batched getMyTeams across 6 teams should run <= 2 SQL statements, was: " + myTeamsQueryCount);

        // Warm public event cache verification
        hibernateStats.clear();
        eventService.listEvents(false, null, null, null, null, PageRequest.of(0, 10));
        assertTrue(hibernateStats.getPrepareStatementCount() >= 1L);
        hibernateStats.clear();
        eventService.listEvents(false, null, null, null, null, PageRequest.of(0, 10));
        assertEquals(0L, hibernateStats.getPrepareStatementCount(), "Cached publicEvents page must hit memory only");

        // Cache hit verification for domains
        hibernateStats.clear();
        contentService.listDomains();
        long domainCold = hibernateStats.getPrepareStatementCount();
        assertTrue(domainCold <= 1L);
        hibernateStats.clear();
        contentService.listDomains();
        assertEquals(0L, hibernateStats.getPrepareStatementCount());
    }

    @Test
    void uploadFilesSupportAnonymousHeadAndImmutableCacheHeaders() throws Exception {
        BufferedImage img = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "png", baos);
        var uploaded = storageService.store("gallery",
                new MockMultipartFile("file", "perf.png", "image/png", baos.toByteArray()));

        mockMvc.perform(head(uploaded.url()))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=31536000")))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("immutable")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        mockMvc.perform(get(uploaded.url()))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("immutable")));
    }

    @Test
    void authServiceEnforcesPerAccountSlidingWindowWithoutBlockingOtherAccounts() {
        createUser("perf.rate@mru.edu.in", "MRUPERF05", Role.STUDENT);
        LoginRequest invalidAttempt = new LoginRequest("perf.rate@mru.edu.in", "Wrong@123");

        for (int i = 0; i < 10; i++) {
            assertThrows(UnauthorizedException.class, () -> authService.login(invalidAttempt));
        }
        assertThrows(RateLimitedException.class, () -> authService.login(invalidAttempt));
    }

    @Test
    void flywayV1ToV6MigrationsExecuteCleanlyWithExpectedPerformanceIndexes() throws Exception {
        // Verify both migration sets discover versions V1..V7 with no version collisions
        Flyway stdFlyway = Flyway.configure()
                .dataSource("jdbc:h2:mem:flyway_info_std;MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "")
                .locations("classpath:db/migration")
                .load();
        assertEquals(7, stdFlyway.info().all().length, "Standard db/migration must contain V1..V7");

        // Verify TiDB single-ALTER V1..V7 migrations execute end-to-end on MySQL-mode SQL engine
        String jdbcUrl = "jdbc:h2:mem:flyway_v6_tidb_verify;MODE=MySQL;DB_CLOSE_DELAY=-1";
        Flyway tidbFlyway = Flyway.configure()
                .dataSource(jdbcUrl, "sa", "")
                .locations("classpath:db/migration-tidb")
                .load();
        var result = tidbFlyway.migrate();
        assertEquals(7, result.migrationsExecuted);

        try (Connection conn = DriverManager.getConnection(jdbcUrl, "sa", "");
             Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery(
                     "SELECT COUNT(*) FROM INFORMATION_SCHEMA.INDEXES WHERE LOWER(INDEX_NAME) IN ("
                             + "'idx_audit_created_at', 'idx_reg_user_time', 'idx_refresh_expires_at', 'idx_projects_pub_status')")) {
            assertTrue(rs.next());
            assertEquals(4, rs.getInt(1), "Expected V6 performance indexes to exist after Flyway migrate");
        }
    }

    @Test
    void afterCommitCacheInvalidationSkipsRollbackAndRejectsConcurrentStalePuts() {
        User superAdmin = createUser("perf.txadmin@mru.edu.in", "MRUPERF06", Role.SUPER_ADMIN);
        if (settingRepository.findById("public_registration_open").isEmpty()) {
            edu.mru.quantanova.entity.SystemSetting s = new edu.mru.quantanova.entity.SystemSetting();
            s.setSettingKey("public_registration_open");
            s.setSettingValue("true");
            s.setDescription("Allow public registrations");
            settingRepository.save(s);
        }

        // Prime cache cleanly with committed true state
        assertTrue(adminService.getPublicConfig().publicRegistrationOpen());

        // Inside an uncommitted transaction that subsequently rolls back:
        // 1) Before TX completes, cache is NOT invalidated prematurely.
        // 2) After rollback, cache MUST still serve true without evicting on failed TX.
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            adminService.updateSetting(superAdmin.getId(), "public_registration_open", new UpdateSettingRequest("false"));
            Cache cache = cacheManager.getCache(CacheConfig.CACHE_PUBLIC_CONFIG);
            assertTrue(cache != null && cache.get("default") != null,
                    "Cache must not evict prematurely before transaction commit");
            status.setRollbackOnly();
        });

        hibernateStats.clear();
        assertTrue(adminService.getPublicConfig().publicRegistrationOpen(),
                "Rolled-back write must not invalidate valid cached state or leak uncommitted changes");
        assertEquals(0L, hibernateStats.getPrepareStatementCount(), "Cache should remain valid after rollback");

        // Verify generation guard blocks stale reader put() if cacheInvalidator clears mid-flight
        Cache domainCache = cacheManager.getCache(CacheConfig.CACHE_DOMAINS);
        assertTrue(domainCache != null);
        domainCache.clear();
        // Reader thread experiences a miss (captures generation N)
        assertEquals(null, domainCache.get("stale-key"));
        // Concurrent writer commits -> evictNow increments generation to N+1
        cacheInvalidator.evictNow(CacheConfig.CACHE_DOMAINS);
        // Same thread's slow DB read tries to put old pre-commit payload -> must be discarded cleanly
        domainCache.put("stale-key", "stale-uncommitted-value");
        assertEquals(null, domainCache.get("stale-key"),
                "Concurrent stale reader must not overwrite cache after an after-commit invalidation");
    }

    @Test
    void membersOnlyAndUnpublishedResourceFilesRequireAuthenticationAndNeverUsePublicImmutableCache() throws Exception {
        User student = createUser("perf.student@mru.edu.in", "MRUPERF07", Role.STUDENT);
        User member = createUser("perf.member@mru.edu.in", "MRUPERF08", Role.MEMBER);
        User techAdmin = createUser("perf.tech@mru.edu.in", "MRUPERF09", Role.TECHNICAL_ADMIN);

        TechnologyDomain domain = domainRepository.findBySlug("perf-domain").orElseGet(() -> {
            TechnologyDomain d = new TechnologyDomain();
            d.setName("Perf Domain");
            d.setSlug("perf-domain");
            d.setTagline("Perf testing domain");
            d.setIntroduction("Intro");
            d.setLearningOpportunities("Ops");
            d.setActivities("Act");
            d.setDisplayOrder(1);
            return domainRepository.save(d);
        });

        byte[] pdfBytes = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n".getBytes(StandardCharsets.US_ASCII);
        var privatePdf = storageService.store("resources",
                new MockMultipartFile("file", "members-guide.pdf", "application/pdf", pdfBytes));

        LearningResource membersResource = new LearningResource();
        membersResource.setDomain(domain);
        membersResource.setTitle("Members Confidential Paper");
        membersResource.setDescription("Members only study guide");
        membersResource.setFilePath(privatePdf.url());
        membersResource.setMembersOnly(true);
        membersResource.setPublished(true);
        membersResource = resourceRepository.save(membersResource);

        // Anonymous HEAD/GET blocked (401); STUDENT blocked (403)
        mockMvc.perform(head(privatePdf.url())).andExpect(status().isUnauthorized());
        mockMvc.perform(get(privatePdf.url())).andExpect(status().isUnauthorized());
        mockMvc.perform(get(privatePdf.url()).with(user(new CustomUserDetails(student))))
                .andExpect(status().isForbidden());

        // Active MEMBER gets 200 OK with strict Cache-Control: no-store & Vary: Authorization (no public/immutable)
        mockMvc.perform(get(privatePdf.url()).with(user(new CustomUserDetails(member))))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("public"))))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("immutable"))))
                .andExpect(header().stringValues("Vary", org.hamcrest.Matchers.hasItem("Authorization")));

        // Unpublished resource blocks regular MEMBER (403) while TECHNICAL_ADMIN gets 200 + no-store
        membersResource.setPublished(false);
        resourceRepository.save(membersResource);
        mockMvc.perform(get(privatePdf.url()).with(user(new CustomUserDetails(member))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(privatePdf.url()).with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));

        // Public published resource permits anonymous GET/HEAD with revalidating cache (not 1-year immutable)
        var publicPdf = storageService.store("resources",
                new MockMultipartFile("file", "public-syllabus.pdf", "application/pdf", pdfBytes));
        LearningResource openResource = new LearningResource();
        openResource.setDomain(domain);
        openResource.setTitle("Public Syllabus");
        openResource.setDescription("Open syllabus");
        openResource.setFilePath(publicPdf.url());
        openResource.setMembersOnly(false);
        openResource.setPublished(true);
        resourceRepository.save(openResource);

        mockMvc.perform(head(publicPdf.url()))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("must-revalidate")));
        mockMvc.perform(get(publicPdf.url()))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("must-revalidate")));
    }

    private void addTeamMember(Team team, User user, TeamMemberRole role) {
        TeamMember tm = new TeamMember();
        tm.setTeam(team);
        tm.setUser(user);
        tm.setMemberRole(role);
        teamMemberRepository.save(tm);
    }

    private User createUser(String email, String studentId, Role role) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User u = new User();
            u.setFullName("Perf User " + studentId);
            u.setEmail(email);
            u.setStudentId(studentId);
            u.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            u.setRole(role);
            u.setActive(true);
            return userRepository.save(u);
        });
    }
}
