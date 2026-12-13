package edu.mru.quantanova;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.mru.quantanova.entity.LearningResource;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.GlobalExceptionHandler;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.repository.LearningResourceRepository;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.StorageService;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Set;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.servlet.HandlerMapping;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MediaErrorAndConditionalCachingTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private StorageService storageService;
    @Autowired private LearningResourceRepository resourceRepository;
    @Autowired private TechnologyDomainRepository domainRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void missingMediaRequestsWithStrictImageAcceptHeadersReturnJson404WithoutNegotiationError() throws Exception {
        String[] paths = {
                "/api/v1/uploads/files/gallery/missing-photo.jpg",
                "/api/v1/uploads/files/gallery/00000000-0000-0000-0000-000000000000.jpg"
        };
        for (String path : paths) {
            mockMvc.perform(get(path).accept(MediaType.IMAGE_JPEG))
                    .andExpect(status().isNotFound())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }

        String[] pngPaths = {
                "/api/v1/uploads/files/gallery/missing-photo.png",
                "/api/v1/uploads/files/gallery/00000000-0000-0000-0000-000000000000.png"
        };
        for (String path : pngPaths) {
            mockMvc.perform(get(path).accept(MediaType.IMAGE_PNG))
                    .andExpect(status().isNotFound())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));

            mockMvc.perform(get(path).accept(MediaType.parseMediaType("image/*")))
                    .andExpect(status().isNotFound())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
    }

    @Test
    void globalExceptionHandlerOverridesPresetImageResponseContentTypeToJson() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();
        for (MediaType preset : new MediaType[]{MediaType.IMAGE_JPEG, MediaType.IMAGE_PNG}) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/uploads/files/gallery/x.png");
            request.setAttribute(HandlerMapping.PRODUCIBLE_MEDIA_TYPES_ATTRIBUTE, Set.of(preset));
            MockHttpServletResponse response = new MockHttpServletResponse();
            response.setContentType(preset.toString());
            RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request, response));
            try {
                var entity = handler.handleNotFound(new ResourceNotFoundException("File not found"));
                assertEquals(404, entity.getStatusCode().value());
                assertEquals(MediaType.APPLICATION_JSON, entity.getHeaders().getContentType());
                assertEquals(MediaType.APPLICATION_JSON_VALUE, response.getContentType());
                assertEquals(null, request.getAttribute(HandlerMapping.PRODUCIBLE_MEDIA_TYPES_ATTRIBUTE));
            } finally {
                RequestContextHolder.resetRequestAttributes();
            }
        }
    }

    @Test
    void unauthorizedAndForbiddenResponsesIncludeJsonAndCacheControlNoStore() throws Exception {
        User student = ensureUser("media.student@mru.edu.in", "MRUMED01", Role.STUDENT);
        User member = ensureUser("media.member@mru.edu.in", "MRUMED02", Role.MEMBER);
        TechnologyDomain domain = ensureDomain("media-test-domain", "Media Test Domain");

        byte[] pdfBytes = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n".getBytes(StandardCharsets.US_ASCII);
        var storedMemberPdf = storageService.store("resources",
                new MockMultipartFile("file", "members-only.pdf", "application/pdf", pdfBytes));

        LearningResource memberDoc = new LearningResource();
        memberDoc.setDomain(domain);
        memberDoc.setTitle("Member Brief");
        memberDoc.setDescription("Private member guide");
        memberDoc.setFilePath(storedMemberPdf.url());
        memberDoc.setMembersOnly(true);
        memberDoc.setPublished(true);
        resourceRepository.saveAndFlush(memberDoc);

        // SecurityConfig authenticationEntryPoint & accessDeniedHandler
        mockMvc.perform(get("/api/v1/members/me").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        mockMvc.perform(get("/api/v1/admin/dashboard").with(user(new CustomUserDetails(student))))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        // UploadController + GlobalExceptionHandler 401/403 on private media (even with Accept: application/pdf or image/png)
        mockMvc.perform(get(storedMemberPdf.url()).accept(MediaType.IMAGE_PNG))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        mockMvc.perform(get(storedMemberPdf.url()).with(user(new CustomUserDetails(student))))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        // Private resource MUST NOT return 304 or become publicly cacheable even if client sends matching ETag
        String quotedPrivateTag = "\"" + storedMemberPdf.fileName() + "\"";
        var memberResult = mockMvc.perform(get(storedMemberPdf.url())
                        .header("If-None-Match", quotedPrivateTag)
                        .with(user(new CustomUserDetails(member))))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().doesNotExist("ETag"))
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(header().string("Cache-Control", not(containsString("public"))))
                .andExpect(header().stringValues("Vary", org.hamcrest.Matchers.hasItem("Authorization")))
                .andReturn();
        assertArrayEquals(pdfBytes, memberResult.getResponse().getContentAsByteArray());
    }

    @Test
    void conditionalEtagRangeHeadAndValidMediaTypesBehaveCorrectly() throws Exception {
        byte[] pngBytes = createEncodedImageBytes("png");
        byte[] jpgBytes = createEncodedImageBytes("jpg");
        byte[] pdfBytes = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n".getBytes(StandardCharsets.US_ASCII);
        byte[] mp4Bytes = new byte[]{0, 0, 0, 24, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm', 0, 0, 2, 0, 'm', 'p', '4', '1', 1, 2, 3, 4};

        var storedPng = storageService.store("gallery",
                new MockMultipartFile("file", "photo.png", "image/png", pngBytes));
        var storedJpg = storageService.store("gallery",
                new MockMultipartFile("file", "poster.jpg", "image/jpeg", jpgBytes));
        var storedMp4 = storageService.store("gallery",
                new MockMultipartFile("file", "clip.mp4", "video/mp4", mp4Bytes));

        TechnologyDomain domain = ensureDomain("media-public-domain", "Media Public Domain");
        var storedPublicPdf = storageService.store("resources",
                new MockMultipartFile("file", "open-notes.pdf", "application/pdf", pdfBytes));
        LearningResource openDoc = new LearningResource();
        openDoc.setDomain(domain);
        openDoc.setTitle("Open Syllabus");
        openDoc.setDescription("Public syllabus");
        openDoc.setFilePath(storedPublicPdf.url());
        openDoc.setMembersOnly(false);
        openDoc.setPublished(true);
        resourceRepository.saveAndFlush(openDoc);

        String quotedPngEtag = "\"" + storedPng.fileName() + "\"";

        // Matching ETag -> 304 Not Modified with 0 body bytes
        var notModified = mockMvc.perform(get(storedPng.url()).header("If-None-Match", quotedPngEtag))
                .andExpect(status().isNotModified())
                .andExpect(header().string("ETag", quotedPngEtag))
                .andExpect(header().string("Cache-Control", containsString("immutable")))
                .andReturn();
        assertEquals(0, notModified.getResponse().getContentAsByteArray().length);

        // Weak ETag / comma-separated list / wildcard -> 304 Not Modified
        mockMvc.perform(get(storedPng.url()).header("If-None-Match", "W/" + quotedPngEtag))
                .andExpect(status().isNotModified());
        mockMvc.perform(get(storedPng.url()).header("If-None-Match", "\"other-etag\", " + quotedPngEtag))
                .andExpect(status().isNotModified());
        mockMvc.perform(get(storedPng.url()).header("If-None-Match", "*"))
                .andExpect(status().isNotModified());

        // Nonexistent UUID with matching ETag still returns 404 JSON (never 304)
        mockMvc.perform(get("/api/v1/uploads/files/gallery/00000000-0000-0000-0000-000000000000.png")
                        .accept(MediaType.IMAGE_PNG)
                        .header("If-None-Match", "\"00000000-0000-0000-0000-000000000000.png\""))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));

        // Non-matching ETag -> normal 200 with full PNG body
        var nonMatching = mockMvc.perform(get(storedPng.url()).header("If-None-Match", "\"stale-etag.png\""))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("ETag", quotedPngEtag))
                .andReturn();
        assertArrayEquals(pngBytes, nonMatching.getResponse().getContentAsByteArray());

        // HEAD -> 200 with Content-Length, Accept-Ranges, ETag, and 0 body bytes
        var headRes = mockMvc.perform(head(storedPng.url()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().longValue("Content-Length", pngBytes.length))
                .andExpect(header().string("Accept-Ranges", "bytes"))
                .andExpect(header().string("ETag", quotedPngEtag))
                .andReturn();
        assertEquals(0, headRes.getResponse().getContentAsByteArray().length);

        // Range -> 206 Partial Content with sliced bytes & 416 out-of-range
        var rangeRes = mockMvc.perform(get(storedMp4.url()).header("Range", "bytes=0-11"))
                .andExpect(status().isPartialContent())
                .andExpect(content().contentType(MediaType.parseMediaType("video/mp4")))
                .andExpect(header().string("Content-Range", "bytes 0-11/" + mp4Bytes.length))
                .andExpect(header().longValue("Content-Length", 12))
                .andReturn();
        assertArrayEquals(Arrays.copyOfRange(mp4Bytes, 0, 12), rangeRes.getResponse().getContentAsByteArray());

        mockMvc.perform(get(storedMp4.url()).header("Range", "bytes=999999-"))
                .andExpect(status().isRequestedRangeNotSatisfiable());

        // Valid JPEG, PNG, PDF (public must-revalidate), and MP4 full 200 responses
        mockMvc.perform(get(storedJpg.url()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("ETag", "\"" + storedJpg.fileName() + "\""));

        mockMvc.perform(get(storedMp4.url()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.parseMediaType("video/mp4")));

        mockMvc.perform(get(storedPublicPdf.url()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Cache-Control", containsString("must-revalidate")));
    }

    private static byte[] createEncodedImageBytes(String format) throws Exception {
        BufferedImage img = new BufferedImage(8, 8, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, format, baos);
        return baos.toByteArray();
    }

    private User ensureUser(String email, String studentId, Role role) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User u = new User();
            u.setFullName("Media Test " + studentId);
            u.setEmail(email);
            u.setStudentId(studentId);
            u.setPasswordHash(passwordEncoder.encode("Pass@1234"));
            u.setRole(role);
            u.setActive(true);
            return userRepository.saveAndFlush(u);
        });
    }

    private TechnologyDomain ensureDomain(String slug, String name) {
        return domainRepository.findBySlug(slug).orElseGet(() -> {
            TechnologyDomain d = new TechnologyDomain();
            d.setName(name);
            d.setSlug(slug);
            d.setTagline("Media testing domain");
            d.setIntroduction("Intro");
            d.setLearningOpportunities("Ops");
            d.setActivities("Act");
            d.setDisplayOrder(1);
            return domainRepository.saveAndFlush(d);
        });
    }
}
