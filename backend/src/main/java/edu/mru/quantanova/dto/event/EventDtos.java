package edu.mru.quantanova.dto.event;

import edu.mru.quantanova.entity.enums.AttendanceStatus;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import edu.mru.quantanova.entity.enums.RegistrationType;
import edu.mru.quantanova.entity.enums.TeamMemberRole;
import edu.mru.quantanova.entity.enums.TeamStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public record EventDtos() {

    public record EventRequest(
            @NotBlank @Size(max = 180) String title,
            @Size(max = 200) String slug,
            @NotBlank String description,
            @Size(max = 500) String posterUrl,
            @NotNull Instant eventDatetime,
            Instant eventEndDatetime,
            @NotBlank @Size(max = 200) String venue,
            @NotBlank @Size(max = 250) String eligibility,
            @NotNull Instant registrationDeadline,
            @Min(1) @Max(500) int seatLimit,
            boolean allowTeamRegistration,
            @Min(1) @Max(10) int minTeamSize,
            @Min(1) @Max(10) int maxTeamSize,
            boolean cancellationAllowed,
            @Min(0) @Max(168) int cancellationCutoffHours,
            RegistrationStatus registrationStatus,
            EventStatus eventStatus
    ) {}

    public record EventDto(
            Long id,
            String title,
            String slug,
            String description,
            String posterUrl,
            Instant eventDatetime,
            Instant eventEndDatetime,
            String venue,
            String eligibility,
            Instant registrationDeadline,
            int seatLimit,
            long registeredCount,
            long seatsRemaining,
            boolean allowTeamRegistration,
            int minTeamSize,
            int maxTeamSize,
            boolean cancellationAllowed,
            int cancellationCutoffHours,
            RegistrationStatus registrationStatus,
            EventStatus eventStatus
    ) {}

    public record CreateTeamRequest(
            @NotNull Long eventId,
            @NotBlank @Size(min = 2, max = 120) String teamName
    ) {}

    public record JoinTeamRequest(
            @NotBlank @Size(min = 4, max = 24) String teamCode
    ) {}

    public record TeamMemberDto(
            Long userId,
            String fullName,
            String studentId,
            TeamMemberRole memberRole,
            Instant joinedAt
    ) {}

    public record TeamDto(
            Long id,
            Long eventId,
            String eventTitle,
            String teamName,
            String teamCode,
            Long leaderUserId,
            TeamStatus status,
            int memberCount,
            int minTeamSize,
            int maxTeamSize,
            List<TeamMemberDto> members
    ) {}

    public record EventRegistrationDto(
            Long id,
            Long eventId,
            String eventTitle,
            Long userId,
            String participantName,
            String studentId,
            String email,
            Long teamId,
            String teamName,
            RegistrationType registrationType,
            EventRegistrationStatus status,
            AttendanceStatus attendanceStatus,
            Instant registeredAt,
            Instant cancelledAt
    ) {}

    public record UpdateAttendanceRequest(@NotNull AttendanceStatus attendanceStatus) {}

    public record BulkAttendanceRequest(
            @NotEmpty List<Long> registrationIds,
            @NotNull AttendanceStatus attendanceStatus
    ) {}

    public record EventAttendanceReportDto(
            Long eventId,
            String eventTitle,
            int seatLimit,
            long activeRegisteredCount,
            long cancelledCount,
            long presentCount,
            long absentCount,
            long pendingCount,
            double attendanceRatePercent
    ) {}

    public record AddTeamMemberRequest(
            @NotBlank @Size(min = 3, max = 160) String identifier
    ) {}

    public record UpdateTeamStatusRequest(@NotNull TeamStatus status) {}
}
