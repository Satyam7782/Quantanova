package edu.mru.quantanova.controller;

import edu.mru.quantanova.config.SecurityConfig;
import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.auth.AuthDtos.AuthTokenResponse;
import edu.mru.quantanova.dto.auth.AuthDtos.ChangePasswordRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.LoginRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.PasswordRecoveryRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.ResetPasswordRequest;
import edu.mru.quantanova.dto.auth.RegisterRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.AuthService;
import edu.mru.quantanova.service.AuthService.AuthSessionResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Registration, login, token refresh, logout, and password management")
public class AuthController {

    private static final String REFRESH_COOKIE = "qn_refresh_token";

    private final AuthService authService;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Strict}")
    private String cookieSameSite;

    @Value("${app.cookie.partitioned:false}")
    private boolean cookiePartitioned;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new student account (STUDENT role only)")
    public ResponseEntity<ApiResponse<AuthTokenResponse>> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response) {
        AuthSessionResult result = authService.register(request);
        attachRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(refreshExpirationMs));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Student account created", result.response()));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and issue JWT + HttpOnly refresh cookie")
    public ResponseEntity<ApiResponse<AuthTokenResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {
        AuthSessionResult result = authService.login(request);
        attachRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(refreshExpirationMs));
        return ResponseEntity.ok(ApiResponse.ok("Login successful", result.response()));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token and issue a fresh access token")
    public ResponseEntity<ApiResponse<AuthTokenResponse>> refresh(
            HttpServletRequest request,
            HttpServletResponse response) {
        String rawToken = extractCookie(request, REFRESH_COOKIE);
        AuthSessionResult result = authService.refresh(rawToken);
        attachRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(refreshExpirationMs));
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed", result.response()));
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke active refresh session and clear cookie")
    public ResponseEntity<ApiResponse<Void>> logout(
            HttpServletRequest request,
            HttpServletResponse response,
            @AuthenticationPrincipal CustomUserDetails principal) {
        String rawToken = extractCookie(request, REFRESH_COOKIE);
        authService.logout(rawToken, principal != null ? principal.getUserId() : null);
        attachRefreshCookie(response, "", Duration.ZERO);
        return ResponseEntity.ok(ApiResponse.ok("Logged out", null));
    }

    @GetMapping("/me")
    @Operation(summary = "Fetch current authenticated user profile")
    public ResponseEntity<ApiResponse<UserSummaryDto>> me(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok("Current user", authService.getCurrentUser(principal.getUserId())));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change authenticated user password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletResponse response) {
        authService.changePassword(principal.getUserId(), request);
        attachRefreshCookie(response, "", Duration.ZERO);
        return ResponseEntity.ok(ApiResponse.ok("Password updated; please sign in again", null));
    }

    @GetMapping("/csrf")
    @Operation(summary = "Issue CSRF token cookie for cookie-backed auth endpoints")
    public ResponseEntity<ApiResponse<Map<String, String>>> csrf(CsrfToken csrfToken) {
        String token = csrfToken.getToken();
        return ResponseEntity.ok(ApiResponse.ok("CSRF token initialized", Map.of(
                "token", token,
                "headerName", csrfToken.getHeaderName()
        )));
    }

    @PostMapping("/recovery-request")
    @Operation(summary = "Log a password recovery request and generate expiring reset token")
    public ResponseEntity<ApiResponse<Void>> recoveryRequest(
            @Valid @RequestBody PasswordRecoveryRequest request) {
        authService.requestPasswordRecovery(request);
        return ResponseEntity.ok(ApiResponse.ok(
                "If an account exists for that email, a time-limited recovery request has been logged for club verification.",
                null));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using an unexpired recovery token")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletResponse response) {
        authService.resetPassword(request);
        attachRefreshCookie(response, "", Duration.ZERO);
        return ResponseEntity.ok(ApiResponse.ok("Password reset complete; please sign in.", null));
    }

    private void attachRefreshCookie(HttpServletResponse response, String token, Duration maxAge) {
        boolean partitioned = SecurityConfig.shouldPartitionCookies(cookiePartitioned, cookieSecure, cookieSameSite);
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .partitioned(partitioned)
                .path("/api/v1/auth")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private static String extractCookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (name.equals(c.getName())) {
                return c.getValue();
            }
        }
        return null;
    }
}
