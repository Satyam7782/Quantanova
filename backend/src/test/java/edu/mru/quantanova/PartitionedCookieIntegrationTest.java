package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.config.SecurityConfig;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.cookie.secure=true",
        "app.cookie.same-site=None",
        "app.cookie.partitioned=true"
})
class PartitionedCookieIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void partitionedGuardRequiresExplicitFlagSecureTrueAndSameSiteNone() {
        assertTrue(SecurityConfig.shouldPartitionCookies(true, true, "None"));
        assertTrue(SecurityConfig.shouldPartitionCookies(true, true, "none"));
        assertFalse(SecurityConfig.shouldPartitionCookies(false, true, "None"));
        assertFalse(SecurityConfig.shouldPartitionCookies(true, false, "None"));
        assertFalse(SecurityConfig.shouldPartitionCookies(true, true, "Strict"));
        assertFalse(SecurityConfig.shouldPartitionCookies(true, true, "Lax"));
        assertFalse(SecurityConfig.shouldPartitionCookies(true, true, null));
    }

    @Test
    void csrfLoginRefreshRotationAndLogoutEmitPartitionedCookiesAndEnforceCsrf() throws Exception {
        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String email = ("chips." + token + "@mru-test.example").toLowerCase();
        String studentId = "CHP" + token.toUpperCase();
        String password = "StrongPass@123";

        // 1. CSRF cookie includes Secure, SameSite=None, Partitioned (and not HttpOnly so JS can read)
        MvcResult csrfRes = mockMvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        List<String> csrfSetCookies = csrfRes.getResponse().getHeaders(HttpHeaders.SET_COOKIE);
        String xsrfHeader = csrfSetCookies.stream()
                .filter(h -> h.startsWith("XSRF-TOKEN="))
                .findFirst()
                .orElseThrow();
        assertTrue(xsrfHeader.contains("Secure"));
        assertTrue(xsrfHeader.contains("SameSite=None"));
        assertTrue(xsrfHeader.contains("Partitioned"));
        assertFalse(xsrfHeader.contains("HttpOnly"));

        String xsrfValue = objectMapper.readTree(csrfRes.getResponse().getContentAsString())
                .path("data").path("token").asText();

        // 2. Register sets Partitioned HttpOnly Secure SameSite=None qn_refresh_token cookie
        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Chips Cookie User",
                                "email", email,
                                "studentId", studentId,
                                "department", "CSE",
                                "academicYear", "3rd Year",
                                "phone", "9876543210",
                                "password", password))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        String regRefreshHeader = regRes.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(h -> h.startsWith("qn_refresh_token="))
                .findFirst()
                .orElseThrow();
        assertTrue(regRefreshHeader.contains("HttpOnly"));
        assertTrue(regRefreshHeader.contains("Secure"));
        assertTrue(regRefreshHeader.contains("SameSite=None"));
        assertTrue(regRefreshHeader.contains("Partitioned"));
        assertTrue(regRefreshHeader.contains("Path=/api/v1/auth"));

        String refreshToken1 = extractCookieValue(regRefreshHeader);
        assertNotNull(refreshToken1);

        // 3. Refresh without CSRF header -> 403 Forbidden
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie("qn_refresh_token", refreshToken1), new Cookie("XSRF-TOKEN", xsrfValue)))
                .andExpect(status().isForbidden());

        // 4. Refresh with valid CSRF + cookie -> 200 OK with rotated Partitioned refresh cookie
        MvcResult refreshRes = mockMvc.perform(post("/api/v1/auth/refresh")
                        .header("X-XSRF-TOKEN", xsrfValue)
                        .cookie(new Cookie("qn_refresh_token", refreshToken1), new Cookie("XSRF-TOKEN", xsrfValue)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        String rotatedHeader = refreshRes.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(h -> h.startsWith("qn_refresh_token="))
                .findFirst()
                .orElseThrow();
        assertTrue(rotatedHeader.contains("HttpOnly"));
        assertTrue(rotatedHeader.contains("Secure"));
        assertTrue(rotatedHeader.contains("SameSite=None"));
        assertTrue(rotatedHeader.contains("Partitioned"));
        String refreshToken2 = extractCookieValue(rotatedHeader);
        assertFalse(refreshToken1.equals(refreshToken2));

        // 5. Replaying old rotated refreshToken1 fails -> 401
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .header("X-XSRF-TOKEN", xsrfValue)
                        .cookie(new Cookie("qn_refresh_token", refreshToken1), new Cookie("XSRF-TOKEN", xsrfValue)))
                .andExpect(status().isUnauthorized());

        // 6. Logout clears qn_refresh_token with Max-Age=0 + Partitioned, and invalidates refreshToken2
        String refreshedAccessToken = objectMapper.readTree(refreshRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
        assertEquals(false, refreshedAccessToken.isBlank());

        MvcResult logoutRes = mockMvc.perform(post("/api/v1/auth/logout")
                        .header("Authorization", "Bearer " + refreshedAccessToken)
                        .header("X-XSRF-TOKEN", xsrfValue)
                        .cookie(new Cookie("qn_refresh_token", refreshToken2), new Cookie("XSRF-TOKEN", xsrfValue)))
                .andExpect(status().isOk())
                .andReturn();

        String clearHeader = logoutRes.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(h -> h.startsWith("qn_refresh_token="))
                .findFirst()
                .orElseThrow();
        assertTrue(clearHeader.contains("Max-Age=0"));
        assertTrue(clearHeader.contains("Partitioned"));

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .header("X-XSRF-TOKEN", xsrfValue)
                        .cookie(new Cookie("qn_refresh_token", refreshToken2), new Cookie("XSRF-TOKEN", xsrfValue)))
                .andExpect(status().isUnauthorized());
    }

    private static String extractCookieValue(String setCookieHeader) {
        int eq = setCookieHeader.indexOf('=');
        int semi = setCookieHeader.indexOf(';');
        if (eq < 0) return null;
        return semi > eq ? setCookieHeader.substring(eq + 1, semi) : setCookieHeader.substring(eq + 1);
    }
}
