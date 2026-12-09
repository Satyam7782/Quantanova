package edu.mru.quantanova.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Sliding-window IP rate limiter for sensitive auth and contact endpoints.
 */
@Component
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final int MAX_REQUESTS_PER_MINUTE = 30;

    private record Bucket(long windowStartEpochSec, int count) {}

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public RateLimitingFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String path = request.getRequestURI();
        boolean isSensitive = path.startsWith("/api/v1/auth/")
                || (path.equals("/api/v1/contact") && "POST".equalsIgnoreCase(request.getMethod()));

        if (!isSensitive) {
            filterChain.doFilter(request, response);
            return;
        }

        String key = request.getRemoteAddr() + ":" + path;
        long nowSec = Instant.now().getEpochSecond();

        Bucket updated = buckets.compute(key, (k, prev) -> {
            if (prev == null || nowSec - prev.windowStartEpochSec() >= 60) {
                return new Bucket(nowSec, 1);
            }
            return new Bucket(prev.windowStartEpochSec(), prev.count() + 1);
        });

        if (updated.count() > MAX_REQUESTS_PER_MINUTE) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            ApiError error = ApiError.of(
                    "RATE_LIMITED",
                    "Too many requests. Please wait a minute before retrying.",
                    null,
                    UUID.randomUUID().toString());
            response.getWriter().write(objectMapper.writeValueAsString(error));
            return;
        }

        filterChain.doFilter(request, response);
    }
}
