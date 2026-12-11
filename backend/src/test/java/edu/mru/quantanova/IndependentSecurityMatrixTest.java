package edu.mru.quantanova;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import java.util.EnumMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Independent Release Candidate Authorization Audit covering unauthenticated callers,
 * STUDENT, MEMBER, and all six administrative roles against every protected endpoint group.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IndependentSecurityMatrixTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void enforcesStrictEndpointAuthorizationAcrossAllRoles() throws Exception {
        Map<Role, CustomUserDetails> actors = new EnumMap<>(Role.class);
        int idx = 1;
        for (Role role : Role.values()) {
            User u = userRepository.findByEmailIgnoreCase("audit." + role.name().toLowerCase() + "@mru.edu.in")
                    .orElseGet(() -> {
                        User created = new User();
                        created.setFullName("Audit " + role.name());
                        created.setEmail("audit." + role.name().toLowerCase() + "@mru.edu.in");
                        created.setStudentId("MRUAUDIT" + role.ordinal());
                        created.setDepartment("CSE");
                        created.setAcademicYear("3rd Year");
                        created.setPasswordHash(passwordEncoder.encode("AuditPass@123"));
                        created.setRole(role);
                        created.setActive(true);
                        return userRepository.saveAndFlush(created);
                    });
            actors.put(role, new CustomUserDetails(u));
            idx++;
        }

        // 1. Unauthenticated callers receive 401 on EVERY protected group
        assertUnauth(get("/api/v1/auth/me"));
        assertUnauth(post("/api/v1/auth/change-password").contentType(MediaType.APPLICATION_JSON).content("{}"));
        assertUnauth(get("/api/v1/users/me"));
        assertUnauth(get("/api/v1/users"));
        assertUnauth(post("/api/v1/users/admin").contentType(MediaType.APPLICATION_JSON).content("{}"));
        assertUnauth(post("/api/v1/users/1/recovery-token"));
        assertUnauth(get("/api/v1/membership-applications/me"));
        assertUnauth(get("/api/v1/membership-applications"));
        assertUnauth(get("/api/v1/members/me"));
        assertUnauth(get("/api/v1/members"));
        assertUnauth(get("/api/v1/events/admin"));
        assertUnauth(post("/api/v1/events").contentType(MediaType.APPLICATION_JSON).content("{}"));
        assertUnauth(get("/api/v1/events/1/export"));
        assertUnauth(get("/api/v1/event-registrations/me"));
        assertUnauth(get("/api/v1/event-registrations/event/1"));
        assertUnauth(get("/api/v1/teams/me"));
        assertUnauth(get("/api/v1/teams/event/1"));
        assertUnauth(get("/api/v1/projects/admin"));
        assertUnauth(get("/api/v1/resources/admin"));
        assertUnauth(get("/api/v1/achievements/admin"));
        assertUnauth(get("/api/v1/announcements/admin"));
        assertUnauth(get("/api/v1/contact"));
        assertUnauth(get("/api/v1/admin/dashboard"));
        assertUnauth(get("/api/v1/admin/settings"));
        assertUnauth(get("/api/v1/admin/audit-logs"));
        assertUnauth(get("/api/v1/admin/export/members"));

        String validCreateAdmin = "{\"fullName\":\"Admin Test\",\"email\":\"x@mru.edu.in\",\"password\":\"Pass@1234\",\"role\":\"EVENT_ADMIN\"}";
        String validRoleUpdate = "{\"role\":\"STUDENT\",\"active\":true}";
        String validEventBody = "{\"title\":\"Evt\",\"description\":\"Desc\",\"venue\":\"Lab\",\"eligibility\":\"All\",\"eventDatetime\":\"2027-01-10T10:00:00Z\",\"registrationDeadline\":\"2027-01-08T10:00:00Z\",\"seatLimit\":50,\"allowTeamRegistration\":false,\"minTeamSize\":1,\"maxTeamSize\":1,\"cancellationAllowed\":true,\"cancellationCutoffHours\":24}";
        String validCommitteeBody = "{\"fullName\":\"Member\",\"designation\":\"Member\",\"domainFocus\":\"General\",\"displayOrder\":1,\"active\":true}";

        // 2. Ordinary STUDENT and MEMBER roles receive 403 across ALL admin endpoints
        for (Role ordinary : new Role[]{Role.STUDENT, Role.MEMBER}) {
            CustomUserDetails p = actors.get(ordinary);
            assertForbidden(get("/api/v1/users"), p);
            assertForbidden(post("/api/v1/users/admin").contentType(MediaType.APPLICATION_JSON).content(validCreateAdmin), p);
            assertForbidden(patch("/api/v1/users/1/role").contentType(MediaType.APPLICATION_JSON).content(validRoleUpdate), p);
            assertForbidden(post("/api/v1/users/1/recovery-token"), p);
            assertForbidden(get("/api/v1/membership-applications"), p);
            assertForbidden(patch("/api/v1/membership-applications/1/review").contentType(MediaType.APPLICATION_JSON).content("{\"decision\":\"APPROVED\",\"reviewNotes\":\"ok\"}"), p);
            assertForbidden(get("/api/v1/members"), p);
            assertForbidden(get("/api/v1/members/1"), p);
            assertForbidden(patch("/api/v1/members/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"ACTIVE\"}"), p);
            assertForbidden(get("/api/v1/events/admin"), p);
            assertForbidden(post("/api/v1/events").contentType(MediaType.APPLICATION_JSON).content(validEventBody), p);
            assertForbidden(get("/api/v1/events/1/export"), p);
            assertForbidden(get("/api/v1/event-registrations/event/1"), p);
            assertForbidden(get("/api/v1/event-registrations/event/1/report"), p);
            assertForbidden(get("/api/v1/teams/event/1"), p);
            assertForbidden(get("/api/v1/projects/admin"), p);
            assertForbidden(get("/api/v1/resources/admin"), p);
            assertForbidden(get("/api/v1/achievements/admin"), p);
            assertForbidden(get("/api/v1/announcements/admin"), p);
            assertForbidden(get("/api/v1/contact"), p);
            assertForbidden(get("/api/v1/admin/dashboard"), p);
            assertForbidden(get("/api/v1/admin/settings"), p);
            assertForbidden(put("/api/v1/admin/settings/homepage_announcement_banner").contentType(MediaType.APPLICATION_JSON).content("{\"settingValue\":\"x\"}"), p);
            assertForbidden(get("/api/v1/admin/audit-logs"), p);
            assertForbidden(get("/api/v1/admin/export/members"), p);
            assertForbidden(multipart("/api/v1/uploads/posters").file(dummyFile()), p);
        }

        // 3. SUPER_ADMIN-only operations blocked for ALL 5 non-super admin roles
        for (Role nonSuper : new Role[]{Role.PRESIDENT, Role.VICE_PRESIDENT, Role.TECHNICAL_ADMIN, Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            CustomUserDetails p = actors.get(nonSuper);
            assertForbidden(post("/api/v1/users/admin").contentType(MediaType.APPLICATION_JSON).content(validCreateAdmin), p);
            assertForbidden(patch("/api/v1/users/1/role").contentType(MediaType.APPLICATION_JSON).content(validRoleUpdate), p);
            assertForbidden(post("/api/v1/users/1/recovery-token"), p);
            assertForbidden(put("/api/v1/admin/settings/homepage_announcement_banner").contentType(MediaType.APPLICATION_JSON).content("{\"settingValue\":\"x\"}"), p);
        }

        // 4. Settings read allowed for SUPER_ADMIN & PRESIDENT, denied for VP/TECH/EVENT/MEDIA
        mockMvc.perform(get("/api/v1/admin/settings").with(user(actors.get(Role.PRESIDENT)))).andExpect(status().isOk());
        for (Role denied : new Role[]{Role.VICE_PRESIDENT, Role.TECHNICAL_ADMIN, Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            assertForbidden(get("/api/v1/admin/settings"), actors.get(denied));
        }

        // 5. Audit logs allowed for SUPER_ADMIN/PRESIDENT/VICE_PRESIDENT, denied for TECH/EVENT/MEDIA
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(actors.get(Role.VICE_PRESIDENT)))).andExpect(status().isOk());
        for (Role denied : new Role[]{Role.TECHNICAL_ADMIN, Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            assertForbidden(get("/api/v1/admin/audit-logs"), actors.get(denied));
        }

        // 6. Membership review & member mutations denied for TECHNICAL_ADMIN, EVENT_ADMIN, MEDIA_ADMIN
        for (Role denied : new Role[]{Role.TECHNICAL_ADMIN, Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            CustomUserDetails p = actors.get(denied);
            assertForbidden(patch("/api/v1/membership-applications/999/review")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"decision\":\"APPROVED\",\"reviewNotes\":\"ok\"}"), p);
            assertForbidden(patch("/api/v1/members/999/status")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"ACTIVE\"}"), p);
        }

        // 7. Events/attendance/teams denied for TECHNICAL_ADMIN & MEDIA_ADMIN
        for (Role denied : new Role[]{Role.TECHNICAL_ADMIN, Role.MEDIA_ADMIN}) {
            CustomUserDetails p = actors.get(denied);
            assertForbidden(get("/api/v1/events/admin"), p);
            assertForbidden(get("/api/v1/events/999/export"), p);
            assertForbidden(get("/api/v1/event-registrations/event/999"), p);
            assertForbidden(get("/api/v1/event-registrations/event/999/report"), p);
            assertForbidden(get("/api/v1/teams/event/999"), p);
            assertForbidden(multipart("/api/v1/uploads/posters").file(dummyFile()), p);
        }

        // 8. Technical content (projects/resources) denied for EVENT_ADMIN & MEDIA_ADMIN
        for (Role denied : new Role[]{Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            CustomUserDetails p = actors.get(denied);
            assertForbidden(get("/api/v1/projects/admin"), p);
            assertForbidden(get("/api/v1/resources/admin"), p);
            assertForbidden(multipart("/api/v1/uploads/projects").file(dummyFile()), p);
            assertForbidden(multipart("/api/v1/uploads/resources").file(dummyFile()), p);
        }

        // 9. Committee management denied for TECHNICAL_ADMIN, EVENT_ADMIN, MEDIA_ADMIN
        for (Role denied : new Role[]{Role.TECHNICAL_ADMIN, Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            CustomUserDetails p = actors.get(denied);
            assertForbidden(post("/api/v1/committee").contentType(MediaType.APPLICATION_JSON).content(validCommitteeBody), p);
            assertForbidden(multipart("/api/v1/uploads/committee").file(dummyFile()), p);
        }

        // 10. Gallery management denied for TECHNICAL_ADMIN
        assertForbidden(multipart("/api/v1/uploads/gallery").file(dummyFile()), actors.get(Role.TECHNICAL_ADMIN));

        // 11. All 6 admin roles CAN access authorized overview analytics (/admin/dashboard)
        for (Role admin : new Role[]{Role.SUPER_ADMIN, Role.PRESIDENT, Role.VICE_PRESIDENT, Role.TECHNICAL_ADMIN, Role.EVENT_ADMIN, Role.MEDIA_ADMIN}) {
            mockMvc.perform(get("/api/v1/admin/dashboard").with(user(actors.get(admin)))).andExpect(status().isOk());
        }
    }

    private void assertUnauth(MockHttpServletRequestBuilder req) throws Exception {
        mockMvc.perform(req).andExpect(status().isUnauthorized());
    }

    private void assertForbidden(MockHttpServletRequestBuilder req, CustomUserDetails principal) throws Exception {
        mockMvc.perform(req.with(user(principal))).andExpect(status().isForbidden());
    }

    private static MockMultipartFile dummyFile() {
        return new MockMultipartFile("file", "test.png", "image/png", new byte[]{1, 2, 3, 4});
    }
}
