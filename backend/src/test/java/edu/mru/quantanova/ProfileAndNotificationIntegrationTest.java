package edu.mru.quantanova;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.content.ContentDtos.AnnouncementRequest;
import edu.mru.quantanova.dto.content.ContentDtos.ContactRequest;
import edu.mru.quantanova.dto.event.EventDtos.EventRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.ReviewApplicationRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.SubmitApplicationRequest;
import edu.mru.quantanova.entity.Notification;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.AnnouncementPriority;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.NotificationRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.ContactService;
import edu.mru.quantanova.service.ContentService;
import edu.mru.quantanova.service.EventService;
import edu.mru.quantanova.service.MembershipService;
import edu.mru.quantanova.service.NotificationService;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProfileAndNotificationIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private NotificationService notificationService;
    @Autowired private MembershipService membershipService;
    @Autowired private ContentService contentService;
    @Autowired private ContactService contactService;
    @Autowired private EventService eventService;
    @Autowired private PasswordEncoder passwordEncoder;

    private User createTestUser(Role role, String prefix) {
        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        User user = new User();
        user.setFullName(prefix + " " + role.name());
        user.setEmail((prefix + "-" + role.name() + "-" + token + "@mru.edu.in").toLowerCase());
        user.setStudentId("QN-" + token.toUpperCase());
        user.setDepartment("CSE");
        user.setAcademicYear("3rd Year");
        user.setPhone("9876543210");
        user.setPasswordHash(passwordEncoder.encode("StrongPass@123"));
        user.setRole(role);
        user.setActive(true);
        return userRepository.save(user);
    }

    private byte[] createPngBytes() throws Exception {
        BufferedImage img = new BufferedImage(8, 8, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }

    @Test
    void allEightRolesCanManageOwnProfileUploadAvatarAndNeverEscalateRole() throws Exception {
        byte[] png = createPngBytes();

        for (Role role : Role.values()) {
            User account = createTestUser(role, "prof");
            CustomUserDetails principal = new CustomUserDetails(account);

            MockMultipartFile avatarFile = new MockMultipartFile(
                    "file", "avatar.png", "image/png", png);

            MvcResult uploadResult = mockMvc.perform(multipart("/api/v1/uploads/avatars")
                            .file(avatarFile)
                            .with(user(principal)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.folder").value("avatars"))
                    .andReturn();

            JsonNode uploadJson = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
            String avatarPath = uploadJson.path("data").path("url").asText();
            assertTrue(avatarPath.startsWith("/api/v1/uploads/files/avatars/"));

            // Avatar image can be fetched cleanly for header/profile <img> rendering
            mockMvc.perform(get(avatarPath))
                    .andExpect(status().isOk())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.IMAGE_PNG));

            // Attempt profile update including attempted role tampering field (ignored)
            String payload = objectMapper.writeValueAsString(Map.of(
                    "fullName", "Updated " + role.name(),
                    "department", "Quantum Research",
                    "academicYear", "4th Year",
                    "phone", "9000011111",
                    "avatarUrl", avatarPath,
                    "role", "SUPER_ADMIN",
                    "active", false
            ));

            mockMvc.perform(put("/api/v1/users/me")
                            .with(user(principal))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.fullName").value("Updated " + role.name()))
                    .andExpect(jsonPath("$.data.avatarUrl").value(avatarPath))
                    .andExpect(jsonPath("$.data.role").value(role.name()))
                    .andExpect(jsonPath("$.data.active").value(true));

            mockMvc.perform(get("/api/v1/users/me").with(user(principal)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.avatarUrl").value(avatarPath))
                    .andExpect(jsonPath("$.data.role").value(role.name()));

            User persisted = userRepository.findById(account.getId()).orElseThrow();
            assertEquals(role, persisted.getRole());
            assertEquals(avatarPath, persisted.getAvatarUrl());
        }

        // Student/Member still cannot upload into admin folders like posters
        User student = createTestUser(Role.STUDENT, "nonadmin");
        mockMvc.perform(multipart("/api/v1/uploads/posters")
                        .file(new MockMultipartFile("file", "poster.png", "image/png", png))
                        .with(user(new CustomUserDetails(student))))
                .andExpect(status().isForbidden());

        // Anonymous users cannot upload avatars, read/update profile, or use invalid javascript URLs
        mockMvc.perform(multipart("/api/v1/uploads/avatars")
                        .file(new MockMultipartFile("file", "anon.png", "image/png", png)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized());

        String invalidAvatarPayload = objectMapper.writeValueAsString(Map.of(
                "fullName", "Safe Name",
                "department", "CSE",
                "academicYear", "3rd Year",
                "phone", "9999988888",
                "avatarUrl", "javascript:alert(1)"
        ));
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(new CustomUserDetails(student)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidAvatarPayload))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_AVATAR_URL"));
    }

    @Test
    void notificationsEnforceRecipientOwnershipFilteringAndMarkAllAsRead() throws Exception {
        User alice = createTestUser(Role.STUDENT, "alice");
        User bob = createTestUser(Role.EVENT_ADMIN, "bob");

        notificationService.notifyUser(
                alice, NotificationCategory.EVENT, "Event One", "Details for Alice 1", "/portal/events", "event", 1L);
        notificationService.notifyUser(
                alice, NotificationCategory.ANNOUNCEMENT, "Announcement Two", "Details for Alice 2", "/announcements", "announcement", 2L);
        notificationService.notifyUser(
                bob, NotificationCategory.ADMINISTRATIVE, "Admin Task", "Private for Bob", "/admin/events", "event", 3L);

        CustomUserDetails alicePrincipal = new CustomUserDetails(alice);
        CustomUserDetails bobPrincipal = new CustomUserDetails(bob);

        // Anonymous rejected
        mockMvc.perform(get("/api/v1/notifications")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/notifications/unread-count")).andExpect(status().isUnauthorized());

        // Alice sees only her 2 unread notifications
        mockMvc.perform(get("/api/v1/notifications/unread-count").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(2));

        MvcResult aliceListRes = mockMvc.perform(get("/api/v1/notifications").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").value(2))
                .andExpect(content().string(containsString("Event One")))
                .andReturn();

        JsonNode aliceListJson = objectMapper.readTree(aliceListRes.getResponse().getContentAsString());
        long aliceFirstId = aliceListJson.path("data").path("content").get(0).path("id").asLong();

        // Bob cannot mark Alice's notification as read -> 403 Forbidden
        mockMvc.perform(patch("/api/v1/notifications/" + aliceFirstId + "/read").with(user(bobPrincipal)))
                .andExpect(status().isForbidden());
        Notification stillUnread = notificationRepository.findById(aliceFirstId).orElseThrow();
        assertFalse(stillUnread.isRead());

        // Alice marks single notification as read -> unread count drops to 1
        mockMvc.perform(patch("/api/v1/notifications/" + aliceFirstId + "/read").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.read").value(true));

        Notification marked = notificationRepository.findById(aliceFirstId).orElseThrow();
        assertTrue(marked.isRead());
        assertNotNull(marked.getReadAt());

        mockMvc.perform(get("/api/v1/notifications/unread-count").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1));

        // Unread filter returns only 1 item for Alice
        mockMvc.perform(get("/api/v1/notifications?unreadOnly=true").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").value(1));

        // Alice marks all read -> unread count drops to 0, Bob stays at 1
        mockMvc.perform(post("/api/v1/notifications/read-all").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.markedCount").value(1));

        mockMvc.perform(get("/api/v1/notifications/unread-count").with(user(alicePrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(0));
        mockMvc.perform(get("/api/v1/notifications/unread-count").with(user(bobPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1));
    }

    @Test
    void domainTriggersRouteNotificationsByRoleWithoutOverexposingAdminAlerts() {
        Map<Role, User> actors = new EnumMap<>(Role.class);
        for (Role role : Role.values()) {
            actors.put(role, createTestUser(role, "route"));
        }

        User student = actors.get(Role.STUDENT);
        User member = actors.get(Role.MEMBER);
        User president = actors.get(Role.PRESIDENT);
        User mediaAdmin = actors.get(Role.MEDIA_ADMIN);
        User superAdmin = actors.get(Role.SUPER_ADMIN);

        // 1. Contact inquiry notifies CONTACT_MANAGE admin roles, NOT STUDENT or MEMBER
        contactService.submitMessage(new ContactRequest(
                "Visitor Name", "visitor@example.com", "Lab Visit", "GENERAL", "Requesting lab tour details."));

        assertTrue(notificationTitlesFor(superAdmin).contains("New Contact Inquiry: Lab Visit"));
        assertTrue(notificationTitlesFor(president).contains("New Contact Inquiry: Lab Visit"));
        assertTrue(notificationTitlesFor(mediaAdmin).contains("New Contact Inquiry: Lab Visit"));
        assertFalse(notificationTitlesFor(student).contains("New Contact Inquiry: Lab Visit"));
        assertFalse(notificationTitlesFor(member).contains("New Contact Inquiry: Lab Visit"));

        // 2. Membership application + review triggers applicant & APPLICATIONS_REVIEW admins
        var applicationDto = membershipService.submitApplication(
                student.getId(),
                new SubmitApplicationRequest(
                        student.getFullName(),
                        student.getEmail(),
                        student.getStudentId(),
                        "CSE",
                        "3rd Year",
                        "9876500000",
                        "Quantum Algorithms",
                        "Qiskit",
                        "Built quantum circuits",
                        null,
                        MembershipCategory.GENERAL));

        assertTrue(notificationTitlesFor(student).contains("Membership Application Submitted"));
        assertTrue(notificationTitlesFor(president).contains("New Membership Application"));
        assertFalse(notificationTitlesFor(mediaAdmin).contains("New Membership Application"));

        membershipService.reviewApplication(
                president.getId(),
                applicationDto.id(),
                new ReviewApplicationRequest(ApplicationStatus.APPROVED, "Strong interest"));
        assertTrue(notificationTitlesFor(student).contains("Membership Application Approved"));

        // 3. Draft event must NOT notify users; published announcement DOES notify active users across roles
        eventService.createEvent(
                superAdmin.getId(),
                new EventRequest(
                        "Hidden Draft Summit",
                        null,
                        "Internal draft workshop",
                        null,
                        Instant.now().plus(10, ChronoUnit.DAYS),
                        Instant.now().plus(10, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS),
                        "Auditorium",
                        "All students",
                        Instant.now().plus(8, ChronoUnit.DAYS),
                        50,
                        false,
                        1,
                        1,
                        true,
                        24,
                        RegistrationStatus.OPEN,
                        EventStatus.DRAFT));
        assertFalse(notificationTitlesFor(student).contains("New Club Event: Hidden Draft Summit"));

        contentService.createAnnouncement(
                superAdmin.getId(),
                new AnnouncementRequest(
                        "Spring Quantum Symposium",
                        "Join the flagship club symposium next month.",
                        AnnouncementPriority.HIGH,
                        true,
                        false,
                        null));
        assertTrue(notificationTitlesFor(student).contains("Spring Quantum Symposium"));
        assertTrue(notificationTitlesFor(mediaAdmin).contains("Spring Quantum Symposium"));

        var symposiumNotif = notificationService.listNotifications(student.getId(), false, PageRequest.of(0, 50))
                .content()
                .stream()
                .filter(n -> "Spring Quantum Symposium".equals(n.title()))
                .findFirst()
                .orElseThrow();
        assertEquals("/portal", symposiumNotif.linkPath());
    }

    @Test
    void avatarLifecycleCleansUpReplacedAndRemovedObjectsAndBlocksExternalAndForeignUrls() throws Exception {
        byte[] png = createPngBytes();
        User student = createTestUser(Role.STUDENT, "avatarlife");
        User otherUser = createTestUser(Role.MEMBER, "avatarother");
        CustomUserDetails principal = new CustomUserDetails(student);
        CustomUserDetails otherPrincipal = new CustomUserDetails(otherUser);

        String avatarOne = uploadAvatarAndReturnPath(principal, png);
        String avatarTwo = uploadAvatarAndReturnPath(principal, png);

        // Assign avatarOne -> stored and served cleanly
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", student.getFullName(),
                                "department", student.getDepartment(),
                                "academicYear", student.getAcademicYear(),
                                "phone", student.getPhone(),
                                "avatarUrl", avatarOne))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").value(avatarOne));
        mockMvc.perform(get(avatarOne)).andExpect(status().isOk());

        // Reject external HTTPS, HTTP, protocol-relative, data, non-avatar folder, traversal, and non-UUID paths
        for (String rejectedUrl : List.of(
                "https://cdn.example.com/evil-avatar.png",
                "http://cdn.example.com/avatar.png",
                "//cdn.example.com/avatar.png",
                "data:image/png;base64,iVBORw0KGgo=",
                "/api/v1/uploads/files/posters/11111111-1111-1111-1111-111111111111.png",
                "/api/v1/uploads/files/avatars/../posters/11111111-1111-1111-1111-111111111111.png",
                "/api/v1/uploads/files/avatars/default-avatar.png")) {
            mockMvc.perform(put("/api/v1/users/me")
                            .with(user(principal))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "fullName", student.getFullName(),
                                    "department", student.getDepartment(),
                                    "academicYear", student.getAcademicYear(),
                                    "phone", student.getPhone(),
                                    "avatarUrl", rejectedUrl))))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.code").value("INVALID_AVATAR_URL"));
        }
        // Failed profile updates must never delete the currently active avatar
        mockMvc.perform(get(avatarOne)).andExpect(status().isOk());

        // Replace avatarOne with avatarTwo -> avatarOne must be deleted after commit, avatarTwo must remain
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", student.getFullName(),
                                "department", student.getDepartment(),
                                "academicYear", student.getAcademicYear(),
                                "phone", student.getPhone(),
                                "avatarUrl", avatarTwo))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").value(avatarTwo));

        mockMvc.perform(get(avatarTwo)).andExpect(status().isOk());
        mockMvc.perform(get(avatarOne)).andExpect(status().isNotFound());

        // Another user cannot claim an avatar currently assigned to student
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(otherPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", otherUser.getFullName(),
                                "department", otherUser.getDepartment(),
                                "academicYear", otherUser.getAcademicYear(),
                                "phone", otherUser.getPhone(),
                                "avatarUrl", avatarTwo))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_AVATAR_URL"));
        mockMvc.perform(get(avatarTwo)).andExpect(status().isOk());

        // Remove avatar -> clears DB field and cleans up avatarTwo object after commit
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", student.getFullName(),
                                "department", student.getDepartment(),
                                "academicYear", student.getAcademicYear(),
                                "phone", student.getPhone(),
                                "avatarUrl", ""))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").doesNotExist());

        User reloaded = userRepository.findById(student.getId()).orElseThrow();
        assertEquals(null, reloaded.getAvatarUrl());
        mockMvc.perform(get(avatarTwo)).andExpect(status().isNotFound());
    }

    @Test
    void existingLegacyExternalAvatarIsPreservedWhenUnchanged() throws Exception {
        User legacyUser = createTestUser(Role.MEMBER, "legacyavatar");
        String legacyUrl = "https://legacy-assets.example.org/members/avatar-42.png";
        legacyUser.setAvatarUrl(legacyUrl);
        legacyUser = userRepository.save(legacyUser);
        CustomUserDetails principal = new CustomUserDetails(legacyUser);

        // Updating profile details while submitting the existing legacy avatarUrl keeps it intact
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Legacy User Renamed",
                                "department", "Physics",
                                "academicYear", "4th Year",
                                "phone", "9111122222",
                                "avatarUrl", legacyUrl))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Legacy User Renamed"))
                .andExpect(jsonPath("$.data.avatarUrl").value(legacyUrl));

        // Omitting avatarUrl also preserves legacy avatar
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Legacy User Again",
                                "department", "Physics",
                                "academicYear", "4th Year",
                                "phone", "9111122222"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatarUrl").value(legacyUrl));

        // Switching to a NEW arbitrary external URL is rejected and original legacy avatar remains
        mockMvc.perform(put("/api/v1/users/me")
                        .with(user(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Legacy User Again",
                                "department", "Physics",
                                "academicYear", "4th Year",
                                "phone", "9111122222",
                                "avatarUrl", "https://attacker.example.net/other.png"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_AVATAR_URL"));

        User persisted = userRepository.findById(legacyUser.getId()).orElseThrow();
        assertEquals(legacyUrl, persisted.getAvatarUrl());
    }

    private String uploadAvatarAndReturnPath(CustomUserDetails principal, byte[] png) throws Exception {
        MvcResult uploadResult = mockMvc.perform(multipart("/api/v1/uploads/avatars")
                        .file(new MockMultipartFile("file", "avatar.png", "image/png", png))
                        .with(user(principal)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(uploadResult.getResponse().getContentAsString())
                .path("data").path("url").asText();
    }

    private List<String> notificationTitlesFor(User user) {
        return notificationService.listNotifications(user.getId(), false, PageRequest.of(0, 50))
                .content()
                .stream()
                .map(n -> n.title())
                .toList();
    }
}
