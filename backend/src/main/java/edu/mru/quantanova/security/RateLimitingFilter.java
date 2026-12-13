package edu.mru.quantanova.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Bounded, reverse-proxy-aware sliding-window IP rate limiter for sensitive mutating endpoints.
 * Periodically evicts expired buckets and enforces a hard upper bound on tracked keys to prevent
 * unbounded memory growth.
 */
@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    static final int WINDOW_SECONDS = 60;
    static final int DEFAULT_MAX_REQUESTS_PER_MINUTE = 30;
    static final int DEFAULT_MAX_BUCKETS = 10_000;

    private static final Set<String> RATE_LIMITED_AUTH_PATHS = Set.of(
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/auth/refresh",
            "/api/v1/auth/recovery-request",
            "/api/v1/auth/reset-password",
            "/api/v1/auth/change-password"
    );

    private static final Set<String> STRICT_RATE_LIMITED_PATHS = Set.of(
            "/api/v1/auth/recovery-request",
            "/api/v1/auth/reset-password",
            "/api/v1/contact"
    );

    private record Bucket(long windowStartEpochSec, int count) {}

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AtomicLong lastCleanupEpochSec = new AtomicLong(0);
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final int maxRequestsPerMinute;
    private final int strictMaxRequestsPerMinute;
    private final int maxBuckets;

    @Value("${app.rate-limit.trust-forwarded-headers:false}")
    private boolean trustForwardedHeaders;

    private Pattern trustedProxyPattern = Pattern.compile("^(127\\.0\\.0\\.1|::1|0:0:0:0:0:0:0:1)$");

    @Autowired
    public RateLimitingFilter(
            ObjectMapper objectMapper,
            @Value("${app.rate-limit.max-requests-per-minute:60}") int maxRequestsPerMinute,
            @Value("${app.rate-limit.strict-max-requests-per-minute:20}") int strictMaxRequestsPerMinute,
            @Value("${app.rate-limit.max-buckets:10000}") int maxBuckets) {
        this(objectMapper, Clock.systemUTC(), maxRequestsPerMinute, strictMaxRequestsPerMinute, maxBuckets);
    }

    RateLimitingFilter(ObjectMapper objectMapper, Clock clock, int maxRequestsPerMinute, int maxBuckets) {
        this(objectMapper, clock, maxRequestsPerMinute, maxRequestsPerMinute, maxBuckets);
    }

    RateLimitingFilter(
            ObjectMapper objectMapper,
            Clock clock,
            int maxRequestsPerMinute,
            int strictMaxRequestsPerMinute,
            int maxBuckets) {
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.maxRequestsPerMinute = Math.max(1, maxRequestsPerMinute);
        this.strictMaxRequestsPerMinute = Math.max(1, strictMaxRequestsPerMinute);
        this.maxBuckets = Math.max(16, maxBuckets);
    }

    @Value("${app.rate-limit.trusted-proxies:^(127\\.0\\.0\\.1|::1|0:0:0:0:0:0:0:1)$}")
    void setTrustedProxiesRegex(String regex) {
        if (regex != null && !regex.isBlank()) {
            this.trustedProxyPattern = Pattern.compile(regex);
        }
    }

    void setTrustForwardedHeaders(boolean trustForwardedHeaders) {
        this.trustForwardedHeaders = trustForwardedHeaders;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();
        boolean isSensitive = "POST".equalsIgnoreCase(method)
                && (RATE_LIMITED_AUTH_PATHS.contains(path) || "/api/v1/contact".equals(path));

        if (!isSensitive) {
            filterChain.doFilter(request, response);
            return;
        }

        long nowSec = clock.instant().getEpochSecond();
        maybeEvictExpiredBuckets(nowSec);

        String clientIp = resolveClientIp(request);
        String key = clientIp + ":" + path;

        if (!buckets.containsKey(key) && buckets.size() >= maxBuckets) {
            evictExpiredBuckets(nowSec);
            trimToCapacity();
        }

        Bucket updated = buckets.compute(key, (k, prev) -> {
            if (prev == null || nowSec - prev.windowStartEpochSec() >= WINDOW_SECONDS) {
                return new Bucket(nowSec, 1);
            }
            return new Bucket(prev.windowStartEpochSec(), prev.count() + 1);
        });

        int effectiveLimit = STRICT_RATE_LIMITED_PATHS.contains(path)
                ? strictMaxRequestsPerMinute
                : maxRequestsPerMinute;

        if (updated.count() > effectiveLimit) {
            long retryAfter = Math.max(1L, WINDOW_SECONDS - (nowSec - updated.windowStartEpochSec()));
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            ApiError error = ApiError.of(
                    "RATE_LIMITED",
                    "Too many requests. Please wait before retrying.",
                    null,
                    UUID.randomUUID().toString());
            response.getWriter().write(objectMapper.writeValueAsString(error));
            return;
        }

        filterChain.doFilter(request, response);
    }

    private static final Pattern IPV4_LITERAL = Pattern.compile(
            "^(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}$");
    private static final Pattern IPV6_HEX_GROUP = Pattern.compile("^[0-9a-fA-F]{1,4}$");

    /**
     * Resolves the client IP safely from the socket peer and trusted proxy chain.
     * Forwarded headers are honored ONLY when enabled and the authentic TCP socket peer matches
     * the trusted proxy pattern, then scanned right-to-left skipping trusted proxies so
     * client-spoofed leftmost entries in X-Forwarded-For can never bypass rate limits.
     */
    String resolveClientIp(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr() != null ? request.getRemoteAddr().trim() : "unknown";
        if (!trustForwardedHeaders || !trustedProxyPattern.matcher(remoteAddr).matches()) {
            return remoteAddr;
        }
        List<String> hops = extractForwardedHops(request);
        for (int i = hops.size() - 1; i >= 0; i--) {
            String candidate = hops.get(i);
            if (isValidIpLiteral(candidate) && !trustedProxyPattern.matcher(candidate).matches()) {
                return candidate;
            }
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null) {
            String candidate = realIp.trim();
            if (isValidIpLiteral(candidate) && !trustedProxyPattern.matcher(candidate).matches()) {
                return candidate;
            }
        }
        return remoteAddr;
    }

    private static List<String> extractForwardedHops(HttpServletRequest request) {
        List<String> hops = new ArrayList<>();
        Enumeration<String> headerValues = request.getHeaders("X-Forwarded-For");
        if (headerValues != null && headerValues.hasMoreElements()) {
            while (headerValues.hasMoreElements()) {
                appendCommaSeparatedHops(headerValues.nextElement(), hops);
            }
            return hops;
        }
        appendCommaSeparatedHops(request.getHeader("X-Forwarded-For"), hops);
        return hops;
    }

    private static void appendCommaSeparatedHops(String headerValue, List<String> hops) {
        if (headerValue == null || headerValue.isBlank()) {
            return;
        }
        for (String part : headerValue.split(",")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty()) {
                hops.add(trimmed);
            }
        }
    }

    static boolean isValidIpLiteral(String candidate) {
        if (candidate == null || candidate.isEmpty() || candidate.length() > 45) {
            return false;
        }
        if (IPV4_LITERAL.matcher(candidate).matches()) {
            return true;
        }
        return isValidIpv6Literal(candidate);
    }

    private static boolean isValidIpv6Literal(String candidate) {
        if (!candidate.contains(":") || candidate.contains(":::")) {
            return false;
        }
        int doubleColon = candidate.indexOf("::");
        if (doubleColon >= 0) {
            if (candidate.indexOf("::", doubleColon + 2) >= 0) {
                return false;
            }
            String left = candidate.substring(0, doubleColon);
            String right = candidate.substring(doubleColon + 2);
            int leftGroups = countIpv6Groups(left, false);
            int rightGroups = countIpv6Groups(right, true);
            return leftGroups >= 0 && rightGroups >= 0 && (leftGroups + rightGroups) <= 7;
        }
        return countIpv6Groups(candidate, true) == 8;
    }

    private static int countIpv6Groups(String segment, boolean allowTrailingIpv4) {
        if (segment.isEmpty()) {
            return 0;
        }
        if (segment.startsWith(":") || segment.endsWith(":")) {
            return -1;
        }
        String[] parts = segment.split(":", -1);
        int groups = 0;
        for (int i = 0; i < parts.length; i++) {
            String part = parts[i];
            if (part.isEmpty()) {
                return -1;
            }
            if (allowTrailingIpv4 && i == parts.length - 1 && part.contains(".")) {
                if (!IPV4_LITERAL.matcher(part).matches()) {
                    return -1;
                }
                groups += 2;
            } else if (IPV6_HEX_GROUP.matcher(part).matches()) {
                groups += 1;
            } else {
                return -1;
            }
        }
        return groups;
    }

    private void maybeEvictExpiredBuckets(long nowSec) {
        long prevCleanup = lastCleanupEpochSec.get();
        if (nowSec - prevCleanup >= WINDOW_SECONDS && lastCleanupEpochSec.compareAndSet(prevCleanup, nowSec)) {
            evictExpiredBuckets(nowSec);
        }
    }

    int evictExpiredBuckets(long nowSec) {
        int removed = 0;
        Iterator<Map.Entry<String, Bucket>> it = buckets.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Bucket> entry = it.next();
            if (nowSec - entry.getValue().windowStartEpochSec() >= WINDOW_SECONDS) {
                it.remove();
                removed++;
            }
        }
        return removed;
    }

    private void trimToCapacity() {
        int excess = buckets.size() - maxBuckets + 1;
        if (excess <= 0) {
            return;
        }
        Iterator<String> keys = buckets.keySet().iterator();
        while (keys.hasNext() && excess > 0) {
            keys.next();
            keys.remove();
            excess--;
        }
    }

    int getBucketCount() {
        return buckets.size();
    }

    void clearBuckets() {
        buckets.clear();
    }
}
