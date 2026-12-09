package edu.mru.quantanova.dto.admin;

import edu.mru.quantanova.entity.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.Map;

public record AdminDtos() {

    public record AdminDashboardStatsDto(
            long totalUsers,
            long activeMembers,
            long pendingApplications,
            long upcomingEvents,
            long openContactMessages,
            long publishedProjects,
            boolean membershipFeeEnabled
    ) {}

    public record UpdateUserRoleRequest(
            @NotNull Role role,
            boolean active
    ) {}

    public record UpdateSettingRequest(
            @NotBlank String settingValue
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
            Map<String, String> notes
    ) {}
}
