package edu.mru.quantanova.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.Iterator;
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

    private record Bucket(long windowStartEpochSec, int count) {}

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AtomicLong lastCleanupEpochSec = new AtomicLong(0);
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final int maxRequestsPerMinute;
    private final int maxBuckets;

    @Value("${app.rate-limit.trust-forwarded-headers:false}")
    private boolean trustForwardedHeaders;

    private Pattern trustedProxyPattern = Pattern.compile("^(127\\.0\\.0\\.1|::1|0:0:0:0:0:0:0:1)$");

    @Autowired
    public RateLimitingFilter(
            ObjectMapper objectMapper,
            @Value("${app.rate-limit.max-requests-per-minute:30}") int maxRequestsPerMinute,
            @Value("${app.rate-limit.max-buckets:10000}") int maxBuckets) {
        this(objectMapper, Clock.systemUTC(), maxRequestsPerMinute, maxBuckets);
    }

    RateLimitingFilter(ObjectMapper objectMapper, Clock clock, int maxRequestsPerMinute, int maxBuckets) {
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.maxRequestsPerMinute = Math.max(1, maxRequestsPerMinute);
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

        if (updated.count() > maxRequestsPerMinute) {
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

    /**
     * Resolves the client IP safely. X-Forwarded-For is honored only when explicitly enabled
     * and the immediate socket peer matches the trusted proxy pattern (preventing header spoofing).
     */
    String resolveClientIp(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr() != null ? request.getRemoteAddr().trim() : "unknown";
        if (!trustForwardedHeaders || !trustedProxyPattern.matcher(remoteAddr).matches()) {
            return remoteAddr;
        }
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            String[] hops = forwardedFor.split(",");
            for (int i = hops.length - 1; i >= 0; i--) {
                String candidate = hops[i].trim();
                if (!candidate.isEmpty() && !trustedProxyPattern.matcher(candidate).matches()) {
                    return candidate;
                }
            }
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return remoteAddr;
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
