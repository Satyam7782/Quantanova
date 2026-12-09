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
import java.util.List;
import java.util.Map;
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

    @Transactional(readOnly = true)
    public PublicConfigDto getPublicConfig() {
        boolean feeEnabled = getBooleanSetting("membership_fee_enabled", false);
        String feeAmount = getStringSetting("membership_fee_amount_inr", "500");
        boolean regOpen = getBooleanSetting("public_registration_open", true);

        return new PublicConfigDto(
                feeEnabled,
                feeAmount,
                regOpen,
                Map.of("feePolicy", feeEnabled
                        ? "Active"
                        : "Provisional INR " + feeAmount + " fee is disabled pending official university approval")
        );
    }

    @Transactional(readOnly = true)
    public AdminDashboardStatsDto getDashboardStats() {
        return new AdminDashboardStatsDto(
                userRepository.count(),
                memberRepository.countByStatus(MemberStatus.ACTIVE),
                applicationRepository.countByStatus(ApplicationStatus.PENDING),
                eventRepository.countByEventStatus(EventStatus.UPCOMING),
                contactRepository.countByStatus(ContactMessageStatus.NEW),
                projectRepository.count(),
                getBooleanSetting("membership_fee_enabled", false)
        );
    }

    @Transactional(readOnly = true)
    public List<SystemSettingDto> listSettings() {
        return settingRepository.findAll().stream().map(mapper::toSettingDto).toList();
    }

    @Transactional
    public SystemSettingDto updateSetting(Long actorId, String key, UpdateSettingRequest request) {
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
    public PagedResponse<AuditLogDto> listAuditLogs(Pageable pageable) {
        return PagedResponse.from(auditLogRepository.findAllByOrderByCreatedAtDesc(pageable).map(mapper::toAuditDto));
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
