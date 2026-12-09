package edu.mru.quantanova.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RateLimitingFilterTest {

    private static class MutableClock extends Clock {
        private Instant current = Instant.parse("2026-12-09T18:00:00Z");

        void advanceSeconds(long seconds) {
            current = current.plusSeconds(seconds);
        }

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current;
        }
    }

    @Test
    void enforcesRateLimitAndEvictsExpiredAndExcessBuckets() throws Exception {
        MutableClock clock = new MutableClock();
        RateLimitingFilter filter = new RateLimitingFilter(new ObjectMapper().findAndRegisterModules(), clock, 3, 20);
        FilterChain okChain = (req, res) -> ((MockHttpServletResponse) res).setStatus(200);

        for (int i = 0; i < 3; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("10.0.0.5");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, okChain);
            assertEquals(200, res.getStatus());
        }

        // 4th attempt within same 60s window triggers 429 RATE_LIMITED with Retry-After
        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        blockedReq.setRemoteAddr("10.0.0.5");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, okChain);
        assertEquals(429, blockedRes.getStatus());
        assertEquals("60", blockedRes.getHeader("Retry-After"));
        assertTrue(blockedRes.getContentAsString().contains("RATE_LIMITED"));

        // Non-sensitive GET routes are not throttled by login bucket
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest getReq = new MockHttpServletRequest("GET", "/api/v1/auth/me");
            getReq.setRemoteAddr("10.0.0.5");
            MockHttpServletResponse getRes = new MockHttpServletResponse();
            filter.doFilter(getReq, getRes, okChain);
            assertEquals(200, getRes.getStatus());
        }

        // Advance past window -> expired entries are evicted cleanly
        clock.advanceSeconds(65);
        for (int i = 0; i < 30; i++) {
            MockHttpServletRequest flood = new MockHttpServletRequest("POST", "/api/v1/contact");
            flood.setRemoteAddr("203.0.113." + i);
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(flood, res, okChain);
            assertEquals(200, res.getStatus());
        }
        assertTrue(filter.getBucketCount() <= 20, "Bucket map must stay bounded by maxBuckets=20");

        clock.advanceSeconds(65);
        int evicted = filter.evictExpiredBuckets(clock.instant().getEpochSecond());
        assertTrue(evicted > 0);
        assertEquals(0, filter.getBucketCount());
    }

    @Test
    void respectsForwardedHeadersOnlyFromTrustedProxies() {
        MutableClock clock = new MutableClock();
        RateLimitingFilter filter = new RateLimitingFilter(new ObjectMapper(), clock, 5, 100);

        MockHttpServletRequest spoofedDirect = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        spoofedDirect.setRemoteAddr("198.51.100.22");
        spoofedDirect.addHeader("X-Forwarded-For", "1.2.3.4");
        filter.setTrustForwardedHeaders(true);
        assertEquals("198.51.100.22", filter.resolveClientIp(spoofedDirect));

        MockHttpServletRequest behindLocalProxy = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        behindLocalProxy.setRemoteAddr("127.0.0.1");
        behindLocalProxy.addHeader("X-Forwarded-For", "203.0.113.99, 127.0.0.1");
        assertEquals("203.0.113.99", filter.resolveClientIp(behindLocalProxy));

        filter.setTrustForwardedHeaders(false);
        assertEquals("127.0.0.1", filter.resolveClientIp(behindLocalProxy));
    }
}
