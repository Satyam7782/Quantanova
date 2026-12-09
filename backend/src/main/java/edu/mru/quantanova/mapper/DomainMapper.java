package edu.mru.quantanova.mapper;

import edu.mru.quantanova.dto.admin.AdminDtos.AuditLogDto;
import edu.mru.quantanova.dto.admin.AdminDtos.SystemSettingDto;
import edu.mru.quantanova.dto.content.ContentDtos.AchievementDto;
import edu.mru.quantanova.dto.content.ContentDtos.AnnouncementDto;
import edu.mru.quantanova.dto.content.ContentDtos.CommitteeMemberDto;
import edu.mru.quantanova.dto.content.ContentDtos.ContactMessageDto;
import edu.mru.quantanova.dto.content.ContentDtos.GalleryItemDto;
import edu.mru.quantanova.dto.content.ContentDtos.ProjectDto;
import edu.mru.quantanova.dto.content.ContentDtos.ResourceDto;
import edu.mru.quantanova.dto.content.ContentDtos.TechnologyDomainDto;
import edu.mru.quantanova.dto.event.EventDtos.EventDto;
import edu.mru.quantanova.dto.event.EventDtos.EventRegistrationDto;
import edu.mru.quantanova.dto.event.EventDtos.TeamDto;
import edu.mru.quantanova.dto.event.EventDtos.TeamMemberDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.MemberDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.MembershipApplicationDto;
import edu.mru.quantanova.entity.Achievement;
import edu.mru.quantanova.entity.Announcement;
import edu.mru.quantanova.entity.AuditLog;
import edu.mru.quantanova.entity.CommitteeMember;
import edu.mru.quantanova.entity.ContactMessage;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.GalleryItem;
import edu.mru.quantanova.entity.LearningResource;
import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.MembershipApplication;
import edu.mru.quantanova.entity.Project;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.Team;
import edu.mru.quantanova.entity.TeamMember;
import edu.mru.quantanova.entity.TechnologyDomain;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class DomainMapper {

    public MembershipApplicationDto toApplicationDto(MembershipApplication app) {
        return new MembershipApplicationDto(
                app.getId(),
                app.getUser().getId(),
                app.getFullName(),
                app.getUniversityEmail(),
                app.getStudentId(),
                app.getDepartment(),
                app.getAcademicYear(),
                app.getContactInfo(),
                app.getAreasOfInterest(),
                app.getSkills(),
                app.getExperience(),
                app.getSkillsExperience(),
                app.getMembershipCategory(),
                app.getStatus(),
                app.getReviewedBy() != null ? app.getReviewedBy().getFullName() : null,
                app.getReviewNotes(),
                app.getReviewedAt(),
                app.getCreatedAt()
        );
    }

    public MemberDto toMemberDto(Member m) {
        return new MemberDto(
                m.getId(),
                m.getUser().getId(),
                m.getUser().getFullName(),
                m.getUser().getEmail(),
                m.getUser().getStudentId(),
                m.getUser().getDepartment(),
                m.getMembershipCode(),
                m.getCategory(),
                m.getStatus(),
                m.isFeeRequired(),
                m.isFeePaid(),
                m.getJoinedDate(),
                m.getValidUntil()
        );
    }

    public EventDto toEventDto(Event e, long registeredCount) {
        long remaining = Math.max(0L, e.getSeatLimit() - registeredCount);
        return new EventDto(
                e.getId(),
                e.getTitle(),
                e.getSlug(),
                e.getDescription(),
                e.getPosterUrl(),
                e.getEventDatetime(),
                e.getEventEndDatetime(),
                e.getVenue(),
                e.getEligibility(),
                e.getRegistrationDeadline(),
                e.getSeatLimit(),
                registeredCount,
                remaining,
                e.isAllowTeamRegistration(),
                e.getMinTeamSize(),
                e.getMaxTeamSize(),
                e.isCancellationAllowed(),
                e.getCancellationCutoffHours(),
                e.getRegistrationStatus(),
                e.getEventStatus()
        );
    }

    public TeamDto toTeamDto(Team t, List<TeamMember> members) {
        List<TeamMemberDto> memberDtos = members.stream()
                .map(tm -> new TeamMemberDto(
                        tm.getUser().getId(),
                        tm.getUser().getFullName(),
                        tm.getUser().getStudentId(),
                        tm.getMemberRole(),
                        tm.getJoinedAt()))
                .toList();
        return new TeamDto(
                t.getId(),
                t.getEvent().getId(),
                t.getEvent().getTitle(),
                t.getTeamName(),
                t.getTeamCode(),
                t.getLeaderUser().getId(),
                t.getStatus(),
                memberDtos.size(),
                t.getEvent().getMinTeamSize(),
                t.getEvent().getMaxTeamSize(),
                memberDtos
        );
    }

    public EventRegistrationDto toRegistrationDto(EventRegistration reg) {
        return new EventRegistrationDto(
                reg.getId(),
                reg.getEvent().getId(),
                reg.getEvent().getTitle(),
                reg.getUser().getId(),
                reg.getUser().getFullName(),
                reg.getUser().getStudentId(),
                reg.getUser().getEmail(),
                reg.getTeam() != null ? reg.getTeam().getId() : null,
                reg.getTeam() != null ? reg.getTeam().getTeamName() : null,
                reg.getRegistrationType(),
                reg.getStatus(),
                reg.getAttendanceStatus(),
                reg.getRegisteredAt(),
                reg.getCancelledAt()
        );
    }

    public TechnologyDomainDto toDomainDto(TechnologyDomain d) {
        return new TechnologyDomainDto(
                d.getId(),
                d.getName(),
                d.getSlug(),
                d.getTagline(),
                d.getIntroduction(),
                d.getLearningOpportunities(),
                d.getActivities(),
                d.getDisplayOrder()
        );
    }

    public ProjectDto toProjectDto(Project p) {
        return new ProjectDto(
                p.getId(),
                p.getDomain().getId(),
                p.getDomain().getName(),
                p.getDomain().getSlug(),
                p.getTitle(),
                p.getSummary(),
                p.getDetails(),
                p.getStatus(),
                p.getLeadNames(),
                p.getTags(),
                p.getRepoUrl(),
                p.getDocumentationUrl(),
                p.getImageUrl(),
                p.isFeatured(),
                p.isPublished(),
                p.getCreatedAt()
        );
    }

    public CommitteeMemberDto toCommitteeDto(CommitteeMember c) {
        return new CommitteeMemberDto(
                c.getId(),
                c.getFullName(),
                c.getDesignation(),
                c.getDomainFocus(),
                c.getDepartment(),
                c.getBiography(),
                c.getTermYear(),
                c.getPhotoUrl(),
                c.getLinkedinUrl(),
                c.getDisplayOrder(),
                c.isActive()
        );
    }

    public AchievementDto toAchievementDto(Achievement a) {
        return new AchievementDto(
                a.getId(),
                a.getTitle(),
                a.getCategory(),
                a.getDescription(),
                a.getAchievedDate(),
                a.getRecipients(),
                a.getProofUrl(),
                a.isPublished()
        );
    }

    public AnnouncementDto toAnnouncementDto(Announcement a) {
        return new AnnouncementDto(
                a.getId(),
                a.getTitle(),
                a.getContent(),
                a.getPriority(),
                a.isPublished(),
                a.isArchived(),
                a.getExpiresAt(),
                a.getCreatedAt()
        );
    }

    public GalleryItemDto toGalleryDto(GalleryItem g) {
        return new GalleryItemDto(
                g.getId(),
                g.getTitle(),
                g.getCategory(),
                g.getMediaType(),
                g.getAlbumName(),
                g.getImageUrl(),
                g.getFilePath(),
                g.getCaption(),
                g.getEvent() != null ? g.getEvent().getId() : null,
                g.getCreatedAt()
        );
    }

    public ResourceDto toResourceDto(LearningResource r) {
        return new ResourceDto(
                r.getId(),
                r.getDomain().getId(),
                r.getDomain().getName(),
                r.getTitle(),
                r.getResourceType(),
                r.getDifficultyLevel(),
                r.getDescription(),
                r.getResourceUrl(),
                r.getFilePath(),
                r.isMembersOnly(),
                r.isPublished()
        );
    }

    public ContactMessageDto toContactDto(ContactMessage m) {
        return new ContactMessageDto(
                m.getId(),
                m.getSenderName(),
                m.getSenderEmail(),
                m.getSubject(),
                m.getInquiryType(),
                m.getMessage(),
                m.getStatus(),
                m.getAdminNotes(),
                m.getCreatedAt()
        );
    }

    public SystemSettingDto toSettingDto(SystemSetting s) {
        return new SystemSettingDto(
                s.getSettingKey(),
                s.getSettingValue(),
                s.getDescription(),
                s.getUpdatedAt()
        );
    }

    public AuditLogDto toAuditDto(AuditLog log) {
        return new AuditLogDto(
                log.getId(),
                log.getActorUser() != null ? log.getActorUser().getId() : null,
                log.getActorRole(),
                log.getAction(),
                log.getTargetEntity(),
                log.getTargetId(),
                log.getDetailsJson(),
                log.getIpAddress(),
                log.getCreatedAt()
        );
    }
}
