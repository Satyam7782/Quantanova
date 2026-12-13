package edu.mru.quantanova.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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

    @Test
    void providesHigherCampusNatHeadroomForLoginWhileKeepingStrictRecoveryAndContactCap() throws Exception {
        MutableClock clock = new MutableClock();
        RateLimitingFilter filter = new RateLimitingFilter(new ObjectMapper().findAndRegisterModules(), clock, 5, 2, 100);
        FilterChain okChain = (req, res) -> ((MockHttpServletResponse) res).setStatus(200);

        for (int i = 0; i < 5; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("198.51.100.77");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, okChain);
            assertEquals(200, res.getStatus());
        }

        // Strict endpoints (/auth/recovery-request, /contact) stay capped at 2/min on the same campus NAT IP
        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/recovery-request");
            req.setRemoteAddr("198.51.100.77");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, okChain);
            assertEquals(200, res.getStatus());
        }
        MockHttpServletRequest blockedRecovery = new MockHttpServletRequest("POST", "/api/v1/auth/recovery-request");
        blockedRecovery.setRemoteAddr("198.51.100.77");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedRecovery, blockedRes, okChain);
        assertEquals(429, blockedRes.getStatus());
    }

    @Test
    void preventsForwardedForSpoofingAcrossMultiHopTrustedProxyChains() throws Exception {
        MutableClock clock = new MutableClock();
        RateLimitingFilter filter = new RateLimitingFilter(new ObjectMapper().findAndRegisterModules(), clock, 2, 2, 100);
        filter.setTrustForwardedHeaders(true);
        filter.setTrustedProxiesRegex("^(127\\.0\\.0\\.1|10\\..*|172\\.16\\..*)$");
        FilterChain okChain = (req, res) -> ((MockHttpServletResponse) res).setStatus(200);

        // Attacker rotates leftmost spoofed IP (1.1.1.x) behind trusted proxy 10.0.0.2; real client 203.0.113.50 stays capped.
        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("10.0.0.2");
            req.addHeader("X-Forwarded-For", "1.1.1." + i + ", 203.0.113.50, 172.16.0.9");
            assertEquals("203.0.113.50", filter.resolveClientIp(req));
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, okChain);
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest spoofAttempt3 = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        spoofAttempt3.setRemoteAddr("10.0.0.2");
        spoofAttempt3.addHeader("X-Forwarded-For", "9.9.9.9, 203.0.113.50, 172.16.0.9");
        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(spoofAttempt3, blocked, okChain);
        assertEquals(429, blocked.getStatus());

        // Malformed non-IP X-Forwarded-For strings are rejected safely in favor of real valid hop / remoteAddr
        MockHttpServletRequest malformedXff = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        malformedXff.setRemoteAddr("10.0.0.2");
        malformedXff.addHeader("X-Forwarded-For", "evil-spoof-string, 198.51.100.88, 10.0.0.1");
        assertEquals("198.51.100.88", filter.resolveClientIp(malformedXff));

        MockHttpServletRequest allGarbageXff = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        allGarbageXff.setRemoteAddr("10.0.0.2");
        allGarbageXff.addHeader("X-Forwarded-For", "garbage-header");
        allGarbageXff.addHeader("X-Real-IP", "also-not-an-ip");
        assertEquals("10.0.0.2", filter.resolveClientIp(allGarbageXff));

        // Multiple separate X-Forwarded-For header lines are aggregated in order before right-to-left peeling
        MockHttpServletRequest multiHeaderReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        multiHeaderReq.setRemoteAddr("10.0.0.2");
        multiHeaderReq.addHeader("X-Forwarded-For", "1.1.1.99");
        multiHeaderReq.addHeader("X-Forwarded-For", "198.51.100.44, 172.16.0.12");
        assertEquals("198.51.100.44", filter.resolveClientIp(multiHeaderReq));

        // Strict IPv6 syntactic validation accepts real IPv6 literals and rejects malformed colon runs
        assertTrue(RateLimitingFilter.isValidIpLiteral("::1"));
        assertTrue(RateLimitingFilter.isValidIpLiteral("2001:db8:85a3::8a2e:370:7334"));
        assertTrue(RateLimitingFilter.isValidIpLiteral("::ffff:192.0.2.128"));
        assertFalse(RateLimitingFilter.isValidIpLiteral("::::"));
        assertFalse(RateLimitingFilter.isValidIpLiteral("2001:db8::1::2"));
        assertFalse(RateLimitingFilter.isValidIpLiteral("1:2:3:4:5:6:7"));
        assertFalse(RateLimitingFilter.isValidIpLiteral("gggg::1"));
    }
}
