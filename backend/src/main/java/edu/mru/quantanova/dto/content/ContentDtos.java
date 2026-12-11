package edu.mru.quantanova.dto.content;

import edu.mru.quantanova.entity.enums.AnnouncementPriority;
import edu.mru.quantanova.entity.enums.ContactMessageStatus;
import edu.mru.quantanova.entity.enums.DifficultyLevel;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import edu.mru.quantanova.entity.enums.ResourceType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;

public record ContentDtos() {

    public record TechnologyDomainDto(
            Long id,
            String name,
            String slug,
            String tagline,
            String introduction,
            String learningOpportunities,
            String activities,
            int displayOrder
    ) {}

    public record ProjectRequest(
            @NotNull Long domainId,
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 400) String summary,
            @NotBlank String details,
            ProjectStatus status,
            @NotBlank @Size(max = 250) String leadNames,
            @Size(max = 300) String tags,
            @Size(max = 500) String repoUrl,
            @Size(max = 500) String documentationUrl,
            @Size(max = 500) String imageUrl,
            boolean featured,
            Boolean published
    ) {}

    public record ProjectDto(
            Long id,
            Long domainId,
            String domainName,
            String domainSlug,
            String title,
            String summary,
            String details,
            ProjectStatus status,
            String leadNames,
            String tags,
            String repoUrl,
            String documentationUrl,
            String imageUrl,
            boolean featured,
            boolean published,
            Instant createdAt
    ) {}

    public record CommitteeRequest(
            Long userId,
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Size(max = 100) String designation,
            @NotBlank @Size(max = 120) String domainFocus,
            @Size(max = 100) String department,
            String biography,
            @Size(max = 30) String termYear,
            @Size(max = 500) String photoUrl,
            @Size(max = 500) String linkedinUrl,
            int displayOrder,
            boolean active
    ) {}

    public record CommitteeMemberDto(
            Long id,
            String fullName,
            String designation,
            String domainFocus,
            String department,
            String biography,
            String termYear,
            String photoUrl,
            String linkedinUrl,
            int displayOrder,
            boolean active
    ) {}

    public record AchievementRequest(
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 80) String category,
            @NotBlank String description,
            @NotNull LocalDate achievedDate,
            @NotBlank @Size(max = 250) String recipients,
            @Size(max = 500) String proofUrl,
            Boolean published
    ) {}

    public record AchievementDto(
            Long id,
            String title,
            String category,
            String description,
            LocalDate achievedDate,
            String recipients,
            String proofUrl,
            boolean published
    ) {}

    public record AnnouncementRequest(
            @NotBlank @Size(max = 180) String title,
            @NotBlank String content,
            AnnouncementPriority priority,
            boolean published,
            Boolean archived,
            Instant expiresAt
    ) {}

    public record AnnouncementDto(
            Long id,
            String title,
            String content,
            AnnouncementPriority priority,
            boolean published,
            boolean archived,
            Instant expiresAt,
            Instant createdAt
    ) {}

    public record GalleryRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 80) String category,
            @Size(max = 24) String mediaType,
            @Size(max = 120) String albumName,
            @NotBlank @Size(max = 500) String imageUrl,
            @Size(max = 500) String filePath,
            @Size(max = 300) String caption,
            Long eventId
    ) {}

    public record GalleryItemDto(
            Long id,
            String title,
            String category,
            String mediaType,
            String albumName,
            String imageUrl,
            String filePath,
            String caption,
            Long eventId,
            Instant createdAt
    ) {}

    public record ResourceRequest(
            @NotNull Long domainId,
            @NotBlank @Size(max = 180) String title,
            @NotNull ResourceType resourceType,
            @NotNull DifficultyLevel difficultyLevel,
            @NotBlank String description,
            @Size(max = 500) String resourceUrl,
            @Size(max = 500) String filePath,
            boolean membersOnly,
            Boolean published
    ) {}

    public record ResourceDto(
            Long id,
            Long domainId,
            String domainName,
            String title,
            ResourceType resourceType,
            DifficultyLevel difficultyLevel,
            String description,
            String resourceUrl,
            String filePath,
            boolean membersOnly,
            boolean published
    ) {}

    public record ContactRequest(
            @NotBlank @Size(min = 2, max = 120) String senderName,
            @NotBlank @Email @Size(max = 160) String senderEmail,
            @NotBlank @Size(min = 3, max = 200) String subject,
            @Size(max = 40) String inquiryType,
            @NotBlank @Size(min = 15, max = 4000) String message
    ) {}

    public record ContactMessageDto(
            Long id,
            String senderName,
            String senderEmail,
            String subject,
            String inquiryType,
            String message,
            ContactMessageStatus status,
            String adminNotes,
            Instant createdAt
    ) {}

    public record UpdateContactStatusRequest(
            @NotNull ContactMessageStatus status,
            @Size(max = 2000) String adminNotes
    ) {}
}
