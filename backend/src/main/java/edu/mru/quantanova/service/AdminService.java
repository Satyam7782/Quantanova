package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.admin.AdminDtos.AdminDashboardStatsDto;
import edu.mru.quantanova.dto.admin.AdminDtos.AuditLogDto;
import edu.mru.quantanova.dto.admin.AdminDtos.PublicConfigDto;
import edu.mru.quantanova.dto.admin.AdminDtos.SystemSettingDto;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateSettingRequest;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.ContactMessageStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.AuditLogRepository;
import edu.mru.quantanova.repository.ContactMessageRepository;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.MemberRepository;
import edu.mru.quantanova.repository.MembershipApplicationRepository;
import edu.mru.quantanova.repository.ProjectRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.UserRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final MemberRepository memberRepository;
    private final MembershipApplicationRepository applicationRepository;
    private final EventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final ContactMessageRepository contactRepository;
    private final ProjectRepository projectRepository;
    private final SystemSettingRepository settingRepository;
    private final AuditLogRepository auditLogRepository;
    private final DomainMapper mapper;
    private final AuditService auditService;

    public AdminService(
            UserRepository userRepository,
            MemberRepository memberRepository,
            MembershipApplicationRepository applicationRepository,
            EventRepository eventRepository,
            EventRegistrationRepository registrationRepository,
            ContactMessageRepository contactRepository,
            ProjectRepository projectRepository,
            SystemSettingRepository settingRepository,
            AuditLogRepository auditLogRepository,
            DomainMapper mapper,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
        this.applicationRepository = applicationRepository;
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.contactRepository = contactRepository;
        this.projectRepository = projectRepository;
        this.settingRepository = settingRepository;
        this.auditLogRepository = auditLogRepository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    private static final Set<String> LOCKED_BRANDING_KEYS = Set.of(
            "official_university_name", "official_club_name", "club_identity"
    );

    @org.springframework.beans.factory.annotation.Value("${app.membership.fee-policy-approved:false}")
    private boolean feePolicyApproved;

    @org.springframework.beans.factory.annotation.Value("${app.storage.type:local}")
    private String storageType = "local";

    @org.springframework.beans.factory.annotation.Value("${app.storage.uploads-enabled:true}")
    private boolean uploadsEnabled = true;

    @org.springframework.beans.factory.annotation.Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @org.springframework.beans.factory.annotation.Value("${app.mail.host:}")
    private String mailHost = "";

    @Transactional(readOnly = true)
    public PublicConfigDto getPublicConfig() {
        boolean feeEnabled = getBooleanSetting("membership_fee_enabled", false);
        String feeAmount = getStringSetting("membership_fee_amount_inr", "500");
        boolean regOpen = getBooleanSetting("public_registration_open", true);
        boolean mailDeliveryEnabled = mailEnabled && mailHost != null && !mailHost.isBlank();

        Map<String, String> siteSettings = new LinkedHashMap<>();
        siteSettings.put("officialContactEmail", getStringSetting("official_contact_email", "quantanova@mru.edu.in"));
        siteSettings.put("officialContactPhone", getStringSetting("official_contact_phone", "+91-000-000-0000 (Official Placeholder)"));
        siteSettings.put("socialLinkedinUrl", getStringSetting("social_linkedin_url", ""));
        siteSettings.put("socialGithubUrl", getStringSetting("social_github_url", ""));
        siteSettings.put("socialInstagramUrl", getStringSetting("social_instagram_url", ""));
        siteSettings.put("homepageAnnouncementBanner", getStringSetting(
                "homepage_announcement_banner", "INNOVATE. RESEARCH. COLLABORATE. LEAD. — Building the Future, Together."));

        return new PublicConfigDto(
                feeEnabled,
                feeAmount,
                regOpen,
                Map.of(
                        "feePolicy", feeEnabled
                                ? "Active"
                                : "Provisional INR " + feeAmount + " fee is disabled pending official university approval",
                        "uploadsEnabled", String.valueOf(uploadsEnabled),
                        "storagePolicy", uploadsEnabled
                                ? ("local".equalsIgnoreCase(storageType)
                                        ? "Temporary local storage (ephemeral across container restarts)"
                                        : "Persistent S3-compatible object storage")
                                : "Production file uploads are restricted until persistent storage is configured; external HTTPS URLs remain supported",
                        "mailDeliveryEnabled", String.valueOf(mailDeliveryEnabled)
                ),
                siteSettings
        );
    }

    @Transactional(readOnly = true)
    public AdminDashboardStatsDto getDashboardStats() {
        List<AuditLogDto> recent = auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 8))
                .getContent()
                .stream()
                .map(mapper::toAuditDto)
                .toList();
        return new AdminDashboardStatsDto(
                userRepository.count(),
                memberRepository.countByStatus(MemberStatus.ACTIVE),
                applicationRepository.countByStatus(ApplicationStatus.PENDING),
                applicationRepository.countByStatus(ApplicationStatus.APPROVED),
                applicationRepository.countByStatus(ApplicationStatus.REJECTED),
                eventRepository.countByEventStatus(EventStatus.UPCOMING),
                registrationRepository.count(),
                contactRepository.countByStatus(ContactMessageStatus.NEW),
                projectRepository.countByPublishedTrue(),
                getBooleanSetting("membership_fee_enabled", false),
                recent
        );
    }

    @Transactional(readOnly = true)
    public List<SystemSettingDto> listSettings() {
        return settingRepository.findAll().stream().map(mapper::toSettingDto).toList();
    }

    @Transactional
    public SystemSettingDto updateSetting(Long actorId, String key, UpdateSettingRequest request) {
        if (LOCKED_BRANDING_KEYS.contains(key)) {
            throw new BusinessRuleException("BRANDING_LOCKED", "Official university and club branding settings cannot be modified");
        }
        if ("membership_fee_enabled".equals(key)
                && Boolean.parseBoolean(request.settingValue().trim())
                && !feePolicyApproved) {
            throw new BusinessRuleException(
                    "FEE_POLICY_NOT_APPROVED",
                    "Official university approval (MEMBERSHIP_FEE_POLICY_APPROVED=true) is required before enabling membership fees");
        }
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        SystemSetting setting = settingRepository.findById(key)
                .orElseThrow(() -> new ResourceNotFoundException("Setting key not found"));
        setting.setSettingValue(request.settingValue().trim());
        setting.setUpdatedBy(actor.getId());
        setting.setUpdatedAt(Instant.now());
        SystemSetting saved = settingRepository.save(setting);
        auditService.record(actor, "SYSTEM_SETTING_UPDATED", "system_settings", key,
                "{\"value\":\"" + saved.getSettingValue().replace("\"", "") + "\"}");
        return mapper.toSettingDto(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogDto> listAuditLogs(String action, String actorRole, String targetEntity, Pageable pageable) {
        return PagedResponse.from(
                auditLogRepository.searchLogs(
                        action != null ? action.trim() : null,
                        actorRole != null ? actorRole.trim() : null,
                        targetEntity != null ? targetEntity.trim() : null,
                        pageable
                ).map(mapper::toAuditDto)
        );
    }

    @Transactional(readOnly = true)
    public String exportEventParticipantsCsv(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found");
        }
        List<EventRegistration> regs = registrationRepository.findByEventIdOrderByRegisteredAtAsc(eventId);
        StringBuilder sb = new StringBuilder("RegistrationID,ParticipantName,StudentID,Email,Type,TeamName,Status,Attendance,RegisteredAt\n");
        for (EventRegistration r : regs) {
            sb.append(r.getId()).append(',')
              .append(csvCell(r.getUser().getFullName())).append(',')
              .append(csvCell(r.getUser().getStudentId())).append(',')
              .append(csvCell(r.getUser().getEmail())).append(',')
              .append(r.getRegistrationType().name()).append(',')
              .append(csvCell(r.getTeam() != null ? r.getTeam().getTeamName() : "")).append(',')
              .append(r.getStatus().name()).append(',')
              .append(r.getAttendanceStatus().name()).append(',')
              .append(r.getRegisteredAt()).append('\n');
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public String exportMembersCsv(MemberStatus status) {
        List<Member> members = status != null
                ? memberRepository.searchMembers(status, null, null, Pageable.unpaged()).getContent()
                : memberRepository.findAll();
        StringBuilder sb = new StringBuilder("MembershipCode,FullName,StudentID,Email,Department,Category,Status,JoinedDate,ValidUntil\n");
        for (Member m : members) {
            sb.append(csvCell(m.getMembershipCode())).append(',')
              .append(csvCell(m.getUser().getFullName())).append(',')
              .append(csvCell(m.getUser().getStudentId())).append(',')
              .append(csvCell(m.getUser().getEmail())).append(',')
              .append(csvCell(m.getUser().getDepartment())).append(',')
              .append(m.getCategory().name()).append(',')
              .append(m.getStatus().name()).append(',')
              .append(m.getJoinedDate()).append(',')
              .append(m.getValidUntil() != null ? m.getValidUntil() : "").append('\n');
        }
        return sb.toString();
    }

    private boolean getBooleanSetting(String key, boolean fallback) {
        return settingRepository.findById(key)
                .map(s -> Boolean.parseBoolean(s.getSettingValue()))
                .orElse(fallback);
    }

    private String getStringSetting(String key, String fallback) {
        return settingRepository.findById(key).map(SystemSetting::getSettingValue).orElse(fallback);
    }

    private static String csvCell(String raw) {
        if (raw == null) return "\"\"";
        String safe = raw;
        if (!safe.isEmpty() && ("=+-@\t\r".indexOf(safe.charAt(0)) >= 0)) {
            safe = "'" + safe;
        }
        return "\"" + safe.replace("\"", "\"\"") + "\"";
    }
}
