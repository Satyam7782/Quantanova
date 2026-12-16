package edu.mru.quantanova.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.ApiError;
import edu.mru.quantanova.security.JwtAuthenticationFilter;
import edu.mru.quantanova.security.RateLimitingFilter;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletResponseWrapper;
import java.io.IOException;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RateLimitingFilter rateLimitingFilter;
    private final ObjectMapper objectMapper;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Strict}")
    private String cookieSameSite;

    @Value("${app.cookie.partitioned:false}")
    private boolean cookiePartitioned;

    /**
     * Enables CHIPS Partitioned attribute only when explicitly requested and paired
     * with Secure + SameSite=None, preserving strict defaults everywhere else.
     */
    public static boolean shouldPartitionCookies(boolean partitionedRequested, boolean secure, String sameSite) {
        return partitionedRequested
                && secure
                && sameSite != null
                && "None".equalsIgnoreCase(sameSite.trim());
    }

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            RateLimitingFilter rateLimitingFilter,
            ObjectMapper objectMapper) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.rateLimitingFilter = rateLimitingFilter;
        this.objectMapper = objectMapper;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        csrfHandler.setCsrfRequestAttributeName(null);
        CookieCsrfTokenRepository baseCsrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        boolean partitioned = shouldPartitionCookies(cookiePartitioned, cookieSecure, cookieSameSite);
        baseCsrfRepository.setCookieCustomizer(cookie -> cookie
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .partitioned(partitioned));
        CsrfTokenRepository csrfRepository = partitioned
                ? wrapWithPartitionedCsrfCookie(baseCsrfRepository, cookieSameSite)
                : baseCsrfRepository;

        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(csrfHandler)
                        .ignoringRequestMatchers(request -> {
                            String uri = request.getRequestURI();
                            return !"/api/v1/auth/refresh".equals(uri) && !"/api/v1/auth/logout".equals(uri);
                        })
                )
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers
                        .contentTypeOptions(Customizer.withDefaults())
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(ref -> ref.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .addHeaderWriter(new StaticHeadersWriter(
                                "Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, authEx) -> writeSecurityError(
                                res, HttpServletResponse.SC_UNAUTHORIZED, "UNAUTHORIZED", "Authentication required"))
                        .accessDeniedHandler((req, res, deniedEx) -> writeSecurityError(
                                res, HttpServletResponse.SC_FORBIDDEN, "ACCESS_DENIED",
                                "You do not have permission to access this resource"))
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/v1/health", "/actuator/health").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers("/api/v1/auth/me", "/api/v1/auth/change-password").authenticated()
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/contact").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/events/admin",
                                "/api/v1/projects/admin",
                                "/api/v1/announcements/admin",
                                "/api/v1/resources/admin",
                                "/api/v1/achievements/admin").authenticated()
                        .requestMatchers(HttpMethod.HEAD,
                                "/api/v1/uploads/files/posters/*",
                                "/api/v1/uploads/files/committee/*",
                                "/api/v1/uploads/files/gallery/*",
                                "/api/v1/uploads/files/projects/*",
                                "/api/v1/uploads/files/resources/*",
                                "/api/v1/uploads/files/avatars/*").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/uploads/files/posters/*",
                                "/api/v1/uploads/files/committee/*",
                                "/api/v1/uploads/files/gallery/*",
                                "/api/v1/uploads/files/projects/*",
                                "/api/v1/uploads/files/resources/*",
                                "/api/v1/uploads/files/avatars/*",
                                "/api/v1/events",
                                "/api/v1/events/*",
                                "/api/v1/projects",
                                "/api/v1/projects/*",
                                "/api/v1/committee",
                                "/api/v1/achievements",
                                "/api/v1/announcements",
                                "/api/v1/gallery",
                                "/api/v1/resources",
                                "/api/v1/domains",
                                "/api/v1/admin/public-config").permitAll()
                        .requestMatchers("/api/v1/admin/**").hasAnyRole(
                                "SUPER_ADMIN", "PRESIDENT", "VICE_PRESIDENT",
                                "TECHNICAL_ADMIN", "EVENT_ADMIN", "MEDIA_ADMIN")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(rateLimitingFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    private static CsrfTokenRepository wrapWithPartitionedCsrfCookie(
            CookieCsrfTokenRepository delegate, String sameSite) {
        return new CsrfTokenRepository() {
            @Override
            public CsrfToken generateToken(HttpServletRequest request) {
                return delegate.generateToken(request);
            }

            @Override
            public void saveToken(CsrfToken token, HttpServletRequest request, HttpServletResponse response) {
                HttpServletResponse wrapped = new HttpServletResponseWrapper(response) {
                    @Override
                    public void addCookie(Cookie cookie) {
                        // Spring Security 6.4 CookieCsrfTokenRepository maps ResponseCookie to Servlet Cookie
                        // on Servlet 6 containers, dropping Partitioned; emit ResponseCookie directly instead.
                        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(cookie.getName(), cookie.getValue())
                                .path(cookie.getPath() != null && !cookie.getPath().isBlank() ? cookie.getPath() : "/")
                                .secure(cookie.getSecure())
                                .httpOnly(cookie.isHttpOnly())
                                .sameSite(sameSite)
                                .partitioned(true);
                        if (cookie.getDomain() != null && !cookie.getDomain().isBlank()) {
                            builder.domain(cookie.getDomain());
                        }
                        if (cookie.getMaxAge() >= 0) {
                            builder.maxAge(cookie.getMaxAge());
                        }
                        response.addHeader(HttpHeaders.SET_COOKIE, builder.build().toString());
                    }
                };
                delegate.saveToken(token, request, wrapped);
            }

            @Override
            public CsrfToken loadToken(HttpServletRequest request) {
                return delegate.loadToken(request);
            }
        };
    }

    private void writeSecurityError(HttpServletResponse res, int status, String code, String message) throws IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setHeader(HttpHeaders.CACHE_CONTROL, CacheControl.noStore().getHeaderValue());
        res.getWriter().write(objectMapper.writeValueAsString(
                ApiError.of(code, message, null, UUID.randomUUID().toString())));
    }
}
