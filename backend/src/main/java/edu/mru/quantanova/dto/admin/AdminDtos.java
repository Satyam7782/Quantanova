package edu.mru.quantanova.dto.admin;

import edu.mru.quantanova.entity.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public record AdminDtos() {

    public record AdminDashboardStatsDto(
            long totalUsers,
            long activeMembers,
            long pendingApplications,
            long approvedApplications,
            long rejectedApplications,
            long upcomingEvents,
            long totalEventRegistrations,
            long openContactMessages,
            long publishedProjects,
            boolean membershipFeeEnabled,
            List<AuditLogDto> recentActivities
    ) {}

    public record CreateAdminUserRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 160) String email,
            @Size(max = 40) String studentId,
            @Size(max = 100) String department,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotNull Role role
    ) {}

    public record UpdateUserRoleRequest(
            @NotNull Role role,
            boolean active
    ) {}

    public record UpdateSettingRequest(
            @NotBlank @Size(max = 255) String settingValue
    ) {}

    public record SystemSettingDto(
            String settingKey,
            String settingValue,
            String description,
            Instant updatedAt
    ) {}

    public record AuditLogDto(
            Long id,
            Long actorUserId,
            String actorRole,
            String action,
            String targetEntity,
            String targetId,
            String detailsJson,
            String ipAddress,
            Instant createdAt
    ) {}

    public record PublicConfigDto(
            boolean membershipFeeEnabled,
            String membershipFeeAmountInr,
            boolean publicRegistrationOpen,
            Map<String, String> notes,
            Map<String, String> siteSettings
    ) {}

    public record UploadFileResponse(
            String folder,
            String fileName,
            String url,
            String contentType,
            long sizeBytes
    ) {}
}
