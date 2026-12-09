package edu.mru.quantanova.dto.membership;

import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import edu.mru.quantanova.validation.UniversityEmail;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;

public record MembershipDtos() {

    public record SubmitApplicationRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @UniversityEmail String universityEmail,
            @NotBlank @Size(min = 4, max = 40) String studentId,
            @NotBlank @Size(max = 100) String department,
            @NotBlank @Size(max = 30) String academicYear,
            @NotBlank @Size(max = 100) String contactInfo,
            @NotBlank @Size(max = 2000) String areasOfInterest,
            @Size(max = 2000) String skills,
            @Size(max = 2000) String experience,
            @Size(max = 2000) String skillsExperience,
            @NotNull MembershipCategory membershipCategory
    ) {}

    public record ReviewApplicationRequest(
            @NotNull ApplicationStatus decision,
            @Size(max = 1000) String reviewNotes
    ) {}

    public record MembershipApplicationDto(
            Long id,
            Long userId,
            String fullName,
            String universityEmail,
            String studentId,
            String department,
            String academicYear,
            String contactInfo,
            String areasOfInterest,
            String skills,
            String experience,
            String skillsExperience,
            MembershipCategory membershipCategory,
            ApplicationStatus status,
            String reviewedByName,
            String reviewNotes,
            Instant reviewedAt,
            Instant createdAt
    ) {}

    public record MemberDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String studentId,
            String department,
            String membershipCode,
            MembershipCategory category,
            MemberStatus status,
            boolean feeRequired,
            boolean feePaid,
            LocalDate joinedDate,
            LocalDate validUntil
    ) {}

    public record MemberProfileDto(
            MemberDto member,
            String academicYear,
            String phone,
            String contactInfo,
            String areasOfInterest,
            String skills,
            String experience,
            String skillsExperience,
            Instant reviewedAt,
            String reviewNotes
    ) {}

    public record UpdateMemberStatusRequest(@NotNull MemberStatus status) {}
}
