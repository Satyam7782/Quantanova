package edu.mru.quantanova.dto.auth;

import edu.mru.quantanova.dto.UserSummaryDto;

public record AuthDtos() {

    public record LoginRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Email String email,
            @jakarta.validation.constraints.NotBlank String password
    ) {}

    public record ChangePasswordRequest(
            @jakarta.validation.constraints.NotBlank String currentPassword,
            @jakarta.validation.constraints.NotBlank
            @jakarta.validation.constraints.Size(min = 8, max = 72)
            String newPassword
    ) {}

    public record PasswordRecoveryRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Email String email
    ) {}

    public record ResetPasswordRequest(
            @jakarta.validation.constraints.NotBlank String token,
            @jakarta.validation.constraints.NotBlank
            @jakarta.validation.constraints.Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
            String newPassword
    ) {}

    public record AuthTokenResponse(
            String accessToken,
            long expiresInMs,
            UserSummaryDto user
    ) {}

    public record AdminRecoveryTokenResponse(
            Long userId,
            String email,
            java.time.Instant expiresAt,
            String recoveryToken
    ) {}

    public record UpdateProfileRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(min = 2, max = 120) String fullName,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 100) String department,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 30) String academicYear,
            @jakarta.validation.constraints.Size(max = 25) String phone,
            @jakarta.validation.constraints.Size(max = 500) String avatarUrl
    ) {
        public UpdateProfileRequest(String fullName, String department, String academicYear, String phone) {
            this(fullName, department, academicYear, phone, null);
        }
    }
}
