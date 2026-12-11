package edu.mru.quantanova;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.entity.CommitteeMember;
import edu.mru.quantanova.entity.GalleryItem;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.CommitteeMemberRepository;
import edu.mru.quantanova.repository.GalleryItemRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import java.time.LocalDate;
import java.util.Map;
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
@TestPropertySource(properties = "app.storage.upload-dir=${java.io.tmpdir}/quantanova-p7-uploads")
class Phase7AdminContentAndPermissionTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private TechnologyDomainRepository domainRepository;
    @Autowired private SystemSettingRepository settingRepository;
    @Autowired private CommitteeMemberRepository committeeRepository;
    @Autowired private GalleryItemRepository galleryRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void rolePermissionMatrixAcrossAllSixAdminRolesAndAuditLogs() throws Exception {
        User superAdmin = createUser("p7.super@mru.edu.in", "MRU7001", Role.SUPER_ADMIN);
        User president = createUser("p7.pres@mru.edu.in", "MRU7002", Role.PRESIDENT);
        User vp = createUser("p7.vp@mru.edu.in", "MRU7003", Role.VICE_PRESIDENT);
        User techAdmin = createUser("p7.tech@mru.edu.in", "MRU7004", Role.TECHNICAL_ADMIN);
        User eventAdmin = createUser("p7.event@mru.edu.in", "MRU7005", Role.EVENT_ADMIN);
        User mediaAdmin = createUser("p7.media@mru.edu.in", "MRU7006", Role.MEDIA_ADMIN);
        User student = createUser("p7.stud@mru.edu.in", "MRU7007", Role.STUDENT);

        // 1. Admin login records ADMIN_LOGIN in audit logs
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("email", "p7.super@mru.edu.in", "password", "AdminPass@1234"))))
                .andExpect(status().isOk());

        // 2. Super Admin can provision another admin; Student & Event Admin cannot
        mockMvc.perform(post("/api/v1/users/admin")
                        .with(user(new CustomUserDetails(eventAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Blocked Admin",
                                "email", "blocked@mru.edu.in",
                                "password", "AdminPass@1234",
                                "role", "MEDIA_ADMIN"))))
                .andExpect(status().isForbidden());

        MvcResult createdRes = mockMvc.perform(post("/api/v1/users/admin")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Second Media",
                                "email", "p7.media2@mru.edu.in",
                                "studentId", "MRU7099",
                                "department", "ECE",
                                "password", "AdminPass@1234",
                                "role", "MEDIA_ADMIN"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.role").value("MEDIA_ADMIN"))
                .andReturn();

        // 3. Protect last active SUPER_ADMIN from demotion/deactivation
        mockMvc.perform(patch("/api/v1/users/" + superAdmin.getId() + "/role")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"PRESIDENT\",\"active\":true}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("LAST_SUPER_ADMIN_PROTECTED"));

        // 4. Audit log restriction: SUPER_ADMIN, PRESIDENT, VICE_PRESIDENT allowed; TECHNICAL_ADMIN, EVENT_ADMIN, MEDIA_ADMIN, STUDENT forbidden
        mockMvc.perform(get("/api/v1/admin/audit-logs?action=ADMIN_LOGIN").with(user(new CustomUserDetails(superAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").isNotEmpty());
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(new CustomUserDetails(president))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(new CustomUserDetails(vp))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(new CustomUserDetails(eventAdmin))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/audit-logs").with(user(new CustomUserDetails(student))))
                .andExpect(status().isForbidden());

        // 5. Domain-specific admin boundaries across Committee, Gallery, Settings, Dashboard
        mockMvc.perform(post("/api/v1/committee")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"X\",\"designation\":\"Domain Lead\",\"domainFocus\":\"Quantum Computing\",\"active\":true}"))
                .andExpect(status().isForbidden());

        MvcResult committeeRes = mockMvc.perform(post("/api/v1/committee")
                        .with(user(new CustomUserDetails(vp)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Dr. Rao\",\"designation\":\"Research Lead\",\"domainFocus\":\"Quantum Computing\",\"department\":\"CSE\",\"biography\":\"Quantum research mentor\",\"termYear\":\"2026-2027\",\"displayOrder\":1,\"active\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.designation").value("Research Lead"))
                .andExpect(jsonPath("$.data.domainFocus").value("Quantum Computing"))
                .andExpect(jsonPath("$.data.termYear").value("2026-2027"))
                .andReturn();
        long committeeId = objectMapper.readTree(committeeRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Missing or unapproved designation / domain focus on committee creation must be rejected
        mockMvc.perform(post("/api/v1/committee")
                        .with(user(new CustomUserDetails(vp)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"No Domain\",\"designation\":\"Domain Lead\",\"active\":true}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/committee")
                        .with(user(new CustomUserDetails(vp)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Invalid Role\",\"designation\":\"Chief Wizard\",\"domainFocus\":\"Quantum Computing\",\"active\":true}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_COMMITTEE_DESIGNATION"));

        mockMvc.perform(post("/api/v1/committee")
                        .with(user(new CustomUserDetails(vp)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Invalid Domain\",\"designation\":\"Domain Lead\",\"domainFocus\":\"Astrology\",\"active\":true}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_COMMITTEE_DOMAIN_FOCUS"));

        // Archived committee member with valid designation/domain and legacy committee records remain functional
        mockMvc.perform(put("/api/v1/committee/" + committeeId)
                        .with(user(new CustomUserDetails(vp)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Dr. Rao\",\"designation\":\"Research Lead\",\"domainFocus\":\"Research & Innovation\",\"department\":\"CSE\",\"biography\":\"Archived mentor\",\"termYear\":\"2025-2026\",\"displayOrder\":1,\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.domainFocus").value("Research & Innovation"))
                .andExpect(jsonPath("$.data.active").value(false));

        CommitteeMember legacyMember = new CommitteeMember();
        legacyMember.setFullName("Satyam Jaiswal");
        legacyMember.setDesignation("Domain Lead");
        legacyMember.setDomainFocus("Tech lead");
        legacyMember.setDepartment("CSE");
        legacyMember.setTermYear("2026-2027");
        legacyMember.setActive(true);
        legacyMember = committeeRepository.saveAndFlush(legacyMember);

        mockMvc.perform(get("/api/v1/committee?includeInactive=true")
                        .with(user(new CustomUserDetails(vp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id==" + legacyMember.getId() + ")].domainFocus").value(org.hamcrest.Matchers.hasItem("Tech lead")));

        mockMvc.perform(put("/api/v1/committee/" + legacyMember.getId())
                        .with(user(new CustomUserDetails(vp)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Satyam Jaiswal\",\"designation\":\"Domain Lead\",\"domainFocus\":\"Tech lead\",\"department\":\"CSE\",\"termYear\":\"2026-2027\",\"displayOrder\":0,\"active\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.domainFocus").value("Tech lead"));

        mockMvc.perform(get("/api/v1/admin/dashboard").with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recentActivities").isArray());

        // Institutional branding cannot be altered; valid site setting can be updated by SUPER_ADMIN only
        SystemSetting contactEmail = new SystemSetting();
        contactEmail.setSettingKey("official_contact_email");
        contactEmail.setSettingValue("old@mru.edu.in");
        settingRepository.saveAndFlush(contactEmail);

        mockMvc.perform(put("/api/v1/admin/settings/official_contact_email")
                        .with(user(new CustomUserDetails(president)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settingValue\":\"hacked@example.com\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/admin/settings/official_club_name")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settingValue\":\"Random Club\"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("BRANDING_LOCKED"));

        mockMvc.perform(put("/api/v1/admin/settings/official_contact_email")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settingValue\":\"quantanova@mru.edu.in\"}"))
                .andExpect(status().isOk());

        long mediaId = objectMapper.readTree(createdRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        mockMvc.perform(patch("/api/v1/users/" + mediaId + "/role")
                        .with(user(new CustomUserDetails(superAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"MEDIA_ADMIN\",\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));
    }

    @Test
    void contentCrudUploadsPublishingArchivingAndContactWorkflowWork() throws Exception {
        User techAdmin = createUser("p7.content.tech@mru.edu.in", "MRU7101", Role.TECHNICAL_ADMIN);
        User mediaAdmin = createUser("p7.content.media@mru.edu.in", "MRU7102", Role.MEDIA_ADMIN);
        User student = createUser("p7.content.stud@mru.edu.in", "MRU7103", Role.STUDENT);

        TechnologyDomain domain = new TechnologyDomain();
        domain.setName("Quantum Computing P7");
        domain.setSlug("quantum-computing-p7");
        domain.setTagline("Test domain");
        domain.setIntroduction("Intro");
        domain.setLearningOpportunities("Learn");
        domain.setActivities("Labs");
        domain.setDisplayOrder(1);
        domain.setActive(true);
        domain = domainRepository.saveAndFlush(domain);

        // 1. Upload security: reject spoofed PNG & upload valid PNG to gallery
        MockMultipartFile badFile = new MockMultipartFile(
                "file", "malware.png", "image/png", "not-a-png-payload".getBytes());
        mockMvc.perform(multipart("/api/v1/uploads/gallery").file(badFile)
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isUnprocessableEntity());

        java.awt.image.BufferedImage img = new java.awt.image.BufferedImage(2, 2, java.awt.image.BufferedImage.TYPE_INT_RGB);
        java.io.ByteArrayOutputStream pngOut = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(img, "png", pngOut);
        MockMultipartFile validPng = new MockMultipartFile("file", "photo.png", "image/png", pngOut.toByteArray());
        MvcResult uploadRes = mockMvc.perform(multipart("/api/v1/uploads/gallery").file(validPng)
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.url").value(containsString("/api/v1/uploads/files/gallery/")))
                .andReturn();

        String storedUrl = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).path("data").path("url").asText();

        // Uploaded image is safely served via storage GET endpoint
        mockMvc.perform(get(storedUrl)).andExpect(status().isOk());

        // Create & delete Gallery item with album metadata + canonical category normalization
        mockMvc.perform(post("/api/v1/gallery")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Invalid Cat Item",
                                "category", "Arbitrary Unapproved Category",
                                "mediaType", "IMAGE",
                                "imageUrl", storedUrl))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_GALLERY_CATEGORY"));

        MvcResult galRes = mockMvc.perform(post("/api/v1/gallery")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Lab Opening",
                                "category", "club activities",
                                "mediaType", "IMAGE",
                                "albumName", "Inauguration 2026",
                                "imageUrl", storedUrl,
                                "caption", "Ribbon cutting"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.category").value("Club Activities"))
                .andExpect(jsonPath("$.data.albumName").value("Inauguration 2026"))
                .andReturn();
        long galId = objectMapper.readTree(galRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Removed categories are rejected for new uploads while existing records remain preserved
        mockMvc.perform(post("/api/v1/gallery")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Removed Option",
                                "category", "Campus Life",
                                "mediaType", "IMAGE",
                                "imageUrl", storedUrl))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_GALLERY_CATEGORY"));

        // Existing legacy gallery records remain readable and editable without breaking
        GalleryItem legacy = new GalleryItem();
        legacy.setTitle("Legacy Team Photo");
        legacy.setCategory("Team");
        legacy.setMediaType("IMAGE");
        legacy.setImageUrl(storedUrl);
        legacy = galleryRepository.saveAndFlush(legacy);

        mockMvc.perform(get("/api/v1/gallery"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[?(@.id==" + legacy.getId() + ")].category").value(org.hamcrest.Matchers.hasItem("Team")));

        mockMvc.perform(put("/api/v1/gallery/" + legacy.getId())
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Updated Legacy Title",
                                "category", "Team",
                                "mediaType", "IMAGE",
                                "imageUrl", storedUrl))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.category").value("Team"));

        mockMvc.perform(delete("/api/v1/gallery/" + galId).with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/v1/gallery/" + legacy.getId()).with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isOk());

        // 2. Student submits project -> unpublished PROPOSED; TECHNICAL_ADMIN reviews & publishes
        MvcResult subRes = mockMvc.perform(post("/api/v1/projects")
                        .with(user(new CustomUserDetails(student)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "domainId", domain.getId(),
                                "title", "Student VQE Paper",
                                "summary", "Variational eigensolver benchmark",
                                "details", "Detailed simulation writeup",
                                "leadNames", "Student Researcher",
                                "tags", "Qiskit,Python"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.published").value(false))
                .andExpect(jsonPath("$.data.status").value("PROPOSED"))
                .andReturn();
        long projId = objectMapper.readTree(subRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(patch("/api/v1/projects/" + projId + "/publish?published=true")
                        .with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.published").value(true))
                .andExpect(jsonPath("$.data.status").value("PUBLISHED"));

        // 3. Resources CRUD & PDF upload
        MockMultipartFile pdfFile = new MockMultipartFile("file", "guide.pdf", "application/pdf", "%PDF-1.7\n...".getBytes());
        MvcResult pdfRes = mockMvc.perform(multipart("/api/v1/uploads/resources").file(pdfFile)
                        .with(user(new CustomUserDetails(techAdmin))))
                .andExpect(status().isCreated())
                .andReturn();
        String pdfUrl = objectMapper.readTree(pdfRes.getResponse().getContentAsString()).path("data").path("url").asText();

        mockMvc.perform(post("/api/v1/resources")
                        .with(user(new CustomUserDetails(techAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "domainId", domain.getId(),
                                "title", "Qiskit Beginner PDF",
                                "resourceType", "GUIDE",
                                "difficultyLevel", "BEGINNER",
                                "description", "Complete starter manual",
                                "filePath", pdfUrl,
                                "membersOnly", false))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.published").value(true));

        // 4. Announcements publish/archive & Achievements create/unpublish
        MvcResult annRes = mockMvc.perform(post("/api/v1/announcements")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Call for Research Abstracts",
                                "content", "Submit before Friday",
                                "priority", "HIGH",
                                "published", true))))
                .andExpect(status().isCreated())
                .andReturn();
        long annId = objectMapper.readTree(annRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(patch("/api/v1/announcements/" + annId + "/state?archived=true")
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.archived").value(true));

        MvcResult achRes = mockMvc.perform(post("/api/v1/achievements")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "National Quantum Finalist",
                                "category", "Competition",
                                "description", "Top 5 nationwide",
                                "achievedDate", LocalDate.now().toString(),
                                "recipients", "Team QuantaNova"))))
                .andExpect(status().isCreated())
                .andReturn();
        long achId = objectMapper.readTree(achRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(patch("/api/v1/achievements/" + achId + "/publish?published=false")
                        .with(user(new CustomUserDetails(mediaAdmin))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.published").value(false));

        // 5. Collaboration inquiry submission -> admin notes & archive
        MvcResult msgRes = mockMvc.perform(post("/api/v1/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "senderName", "Partner Lead",
                                "senderEmail", "partner@org.example",
                                "subject", "Joint Quantum Seminar",
                                "inquiryType", "COLLABORATION",
                                "message", "We would like to co-host a beginner quantum computing seminar at MRU."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.inquiryType").value("COLLABORATION"))
                .andReturn();
        long msgId = objectMapper.readTree(msgRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(patch("/api/v1/contact/" + msgId + "/status")
                        .with(user(new CustomUserDetails(mediaAdmin)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ARCHIVED\",\"adminNotes\":\"Forwarded to faculty advisor\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ARCHIVED"))
                .andExpect(jsonPath("$.data.adminNotes").value("Forwarded to faculty advisor"));
    }

    private User createUser(String email, String studentId, Role role) {
        User u = new User();
        u.setFullName(role.name() + " User");
        u.setEmail(email);
        u.setStudentId(studentId);
        u.setDepartment("CSE");
        u.setAcademicYear("3rd Year");
        u.setPasswordHash(passwordEncoder.encode("AdminPass@1234"));
        u.setRole(role);
        u.setActive(true);
        return userRepository.saveAndFlush(u);
    }
}
