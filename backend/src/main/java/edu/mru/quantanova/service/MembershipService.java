package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.membership.MembershipDtos.MemberDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.MemberProfileDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.MembershipApplicationDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.ReviewApplicationRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.SubmitApplicationRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.UpdateMemberStatusRequest;
import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.MembershipApplication;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.MemberRepository;
import edu.mru.quantanova.repository.MembershipApplicationRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MembershipService {

    private final MembershipApplicationRepository applicationRepository;
    private final MemberRepository memberRepository;
    private final UserRepository userRepository;
    private final SystemSettingRepository settingRepository;
    private final DomainMapper mapper;
    private final AuditService auditService;
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Value("${app.membership.fee-enabled:false}")
    private boolean configuredFeeEnabled;

    public MembershipService(
            MembershipApplicationRepository applicationRepository,
            MemberRepository memberRepository,
            UserRepository userRepository,
            SystemSettingRepository settingRepository,
            DomainMapper mapper,
            AuditService auditService) {
        this.applicationRepository = applicationRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.settingRepository = settingRepository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    @Transactional
    public MembershipApplicationDto submitApplication(Long userId, SubmitApplicationRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (memberRepository.existsByUserId(userId)) {
            throw new DuplicateResourceException("You are already a confirmed MRU–QuantaNova member");
        }

        applicationRepository.findFirstByUserIdAndStatusIn(
                        userId, List.of(ApplicationStatus.PENDING, ApplicationStatus.UNDER_REVIEW))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("You already have an active membership application in review");
                });

        String skills = request.skills() != null && !request.skills().isBlank() ? request.skills().trim() : null;
        String experience = request.experience() != null && !request.experience().isBlank() ? request.experience().trim() : null;
        String combinedSkillsExp = request.skillsExperience() != null && !request.skillsExperience().isBlank()
                ? request.skillsExperience().trim()
                : buildCombinedSkillsExperience(skills, experience);
        if (combinedSkillsExp.isBlank()) {
            throw new BusinessRuleException("SKILLS_REQUIRED", "Skills or experience details are required");
        }

        MembershipApplication app = new MembershipApplication();
        app.setUser(user);
        app.setFullName(request.fullName().trim());
        app.setUniversityEmail(request.universityEmail().trim().toLowerCase());
        app.setStudentId(request.studentId().trim().toUpperCase());
        app.setDepartment(request.department().trim());
        app.setAcademicYear(request.academicYear().trim());
        app.setContactInfo(request.contactInfo().trim());
        app.setAreasOfInterest(request.areasOfInterest().trim());
        app.setSkills(skills);
        app.setExperience(experience);
        app.setSkillsExperience(combinedSkillsExp);
        app.setMembershipCategory(request.membershipCategory());
        app.setStatus(ApplicationStatus.PENDING);

        MembershipApplication saved = applicationRepository.save(app);
        auditService.record(user, "MEMBERSHIP_APPLICATION_SUBMITTED", "membership_applications", saved.getId().toString(), null);
        if (notificationService != null) {
            notificationService.notifyUser(
                    user,
                    NotificationCategory.APPLICATION,
                    "Membership Application Submitted",
                    "Your " + saved.getMembershipCategory().name() + " membership application has been submitted and is awaiting review.",
                    "/portal/membership",
                    "membership_application",
                    saved.getId());
            notificationService.notifyRolePermission(
                    Permission.APPLICATIONS_REVIEW,
                    user.getId(),
                    NotificationCategory.APPLICATION,
                    "New Membership Application",
                    user.getFullName() + " submitted a " + saved.getMembershipCategory().name() + " membership application.",
                    "/admin/applications",
                    "membership_application",
                    saved.getId());
        }
        return mapper.toApplicationDto(saved);
    }

    @Transactional(readOnly = true)
    public List<MembershipApplicationDto> getMyApplications(Long userId) {
        return applicationRepository.findByUserIdWithDetailsOrderByCreatedAtDesc(userId)
                .stream()
                .map(mapper::toApplicationDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<MembershipApplicationDto> listApplications(
            ApplicationStatus status,
            MembershipCategory category,
            String q,
            Pageable pageable) {
        String cleanQuery = q != null ? q.trim() : null;
        Page<MembershipApplicationDto> page = applicationRepository
                .searchApplications(status, category, cleanQuery, pageable)
                .map(mapper::toApplicationDto);
        return PagedResponse.from(page);
    }

    @Transactional
    public MembershipApplicationDto reviewApplication(Long reviewerId, Long applicationId, ReviewApplicationRequest request) {
        User reviewer = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Reviewer not found"));
        MembershipApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership application not found"));

        if (app.getStatus() == ApplicationStatus.APPROVED || app.getStatus() == ApplicationStatus.REJECTED) {
            throw new BusinessRuleException("INVALID_TRANSITION", "Finalized applications cannot be re-reviewed");
        }
        if (request.decision() == ApplicationStatus.PENDING) {
            throw new BusinessRuleException("INVALID_TRANSITION", "Cannot transition application back to PENDING");
        }

        app.setStatus(request.decision());
        app.setReviewedBy(reviewer);
        app.setReviewNotes(request.reviewNotes());
        app.setReviewedAt(Instant.now());
        MembershipApplication saved = applicationRepository.save(app);

        if (request.decision() == ApplicationStatus.APPROVED && !memberRepository.existsByUserId(app.getUser().getId())) {
            boolean settingFeeEnabled = settingRepository.findById("membership_fee_enabled")
                    .map(s -> Boolean.parseBoolean(s.getSettingValue()))
                    .orElse(false);
            boolean feeRequired = configuredFeeEnabled || settingFeeEnabled;

            Member member = new Member();
            member.setUser(app.getUser());
            member.setApplication(saved);
            member.setMembershipCode(String.format("QN-%d-%04d", LocalDate.now().getYear(), saved.getId()));
            member.setCategory(saved.getMembershipCategory());
            member.setFeeRequired(feeRequired);
            member.setFeePaid(false);
            // If fee enforcement is ever enabled, unpaid memberships enter PENDING_PAYMENT and do NOT activate.
            member.setStatus(feeRequired ? MemberStatus.PENDING_PAYMENT : MemberStatus.ACTIVE);
            member.setJoinedDate(LocalDate.now());
            member.setValidUntil(LocalDate.now().plusYears(1));
            memberRepository.save(member);

            if (!feeRequired && app.getUser().getRole() == Role.STUDENT) {
                app.getUser().setRole(Role.MEMBER);
                userRepository.save(app.getUser());
            }
        }

        auditService.record(reviewer, "MEMBERSHIP_APPLICATION_" + request.decision().name(),
                "membership_applications", saved.getId().toString(), null);
        if (notificationService != null) {
            String title = request.decision() == ApplicationStatus.APPROVED
                    ? "Membership Application Approved"
                    : "Membership Application Reviewed";
            String msg = request.decision() == ApplicationStatus.APPROVED
                    ? "Welcome to MRU–QuantaNova! Your membership application has been approved."
                    : "Your membership application was marked as " + request.decision().name() + "."
                    + (request.reviewNotes() != null && !request.reviewNotes().isBlank()
                    ? " Notes: " + request.reviewNotes().trim() : "");
            notificationService.notifyUser(
                    app.getUser(),
                    NotificationCategory.MEMBERSHIP,
                    title,
                    msg,
                    "/portal/membership",
                    "membership_application",
                    saved.getId());
        }
        return mapper.toApplicationDto(saved);
    }

    @Transactional(readOnly = true)
    public MemberDto getMyMembership(Long userId) {
        Member member = memberRepository.findByUserIdWithUser(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Confirmed membership record not found"));
        return mapper.toMemberDto(member);
    }

    @Transactional(readOnly = true)
    public PagedResponse<MemberDto> listMembers(
            MemberStatus status,
            MembershipCategory category,
            String q,
            Pageable pageable) {
        String cleanQuery = q != null ? q.trim() : null;
        Page<MemberDto> page = memberRepository
                .searchMembers(status, category, cleanQuery, pageable)
                .map(mapper::toMemberDto);
        return PagedResponse.from(page);
    }

    @Transactional(readOnly = true)
    public MemberProfileDto getMemberProfile(Long memberId) {
        Member member = memberRepository.findByIdWithDetails(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        MembershipApplication app = member.getApplication();
        User u = member.getUser();
        return new MemberProfileDto(
                mapper.toMemberDto(member),
                u.getAcademicYear(),
                u.getPhone(),
                app.getContactInfo(),
                app.getAreasOfInterest(),
                app.getSkills(),
                app.getExperience(),
                app.getSkillsExperience(),
                app.getReviewedAt(),
                app.getReviewNotes()
        );
    }

    private static String buildCombinedSkillsExperience(String skills, String experience) {
        if (skills == null && experience == null) return "";
        if (experience == null) return "Skills: " + skills;
        if (skills == null) return "Experience: " + experience;
        return "Skills: " + skills + "\nExperience: " + experience;
    }

    @Transactional
    public MemberDto updateMemberStatus(Long actorId, Long memberId, UpdateMemberStatusRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        if (request.status() == MemberStatus.ACTIVE && member.isFeeRequired() && !member.isFeePaid()) {
            throw new BusinessRuleException(
                    "FEE_PAYMENT_REQUIRED",
                    "Unpaid memberships cannot become ACTIVE while membership fee enforcement is enabled");
        }
        member.setStatus(request.status());
        Member saved = memberRepository.save(member);
        auditService.record(actor, "MEMBER_STATUS_UPDATED", "members", saved.getId().toString(),
                "{\"status\":\"" + request.status().name() + "\"}");
        if (notificationService != null) {
            notificationService.notifyUser(
                    saved.getUser(),
                    NotificationCategory.MEMBERSHIP,
                    "Membership Status Updated",
                    "Your club membership status is now " + request.status().name() + ".",
                    "/portal/membership",
                    "member",
                    saved.getId());
        }
        return mapper.toMemberDto(saved);
    }
}
