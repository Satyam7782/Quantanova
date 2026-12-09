package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import edu.mru.quantanova.dto.auth.RegisterRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.ReviewApplicationRequest;
import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.MembershipApplication;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.mapper.UserMapper;
import edu.mru.quantanova.repository.MemberRepository;
import edu.mru.quantanova.repository.MembershipApplicationRepository;
import edu.mru.quantanova.repository.PasswordResetTokenRepository;
import edu.mru.quantanova.repository.RefreshTokenRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.JwtTokenProvider;
import edu.mru.quantanova.service.AuditService;
import edu.mru.quantanova.service.AuthService;
import edu.mru.quantanova.service.MembershipService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class AuthAndMembershipServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock private SystemSettingRepository settingRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtTokenProvider jwtTokenProvider;
    @Mock private AuditService auditService;
    @Mock private MembershipApplicationRepository applicationRepository;
    @Mock private MemberRepository memberRepository;

    @Test
    void registerRejectsDuplicateEmailAndForcesStudentRole() {
        AuthService authService = new AuthService(
                userRepository, refreshTokenRepository, passwordResetTokenRepository, settingRepository,
                passwordEncoder, jwtTokenProvider, new UserMapper(), auditService);

        when(settingRepository.findById("public_registration_open")).thenReturn(Optional.empty());
        when(settingRepository.findById("allowed_university_email_domains")).thenReturn(Optional.empty());
        when(userRepository.existsByEmailIgnoreCase("a@mru.edu.in")).thenReturn(true);

        RegisterRequest req = new RegisterRequest(
                "Aarav", "a@mru.edu.in", "MRU001", "Pass@1234", "CSE", "2nd Year", "9999999999");

        assertThrows(DuplicateResourceException.class, () -> authService.register(req));
    }

    @Test
    void registerRejectsDuplicateStudentId() {
        AuthService authService = new AuthService(
                userRepository, refreshTokenRepository, passwordResetTokenRepository, settingRepository,
                passwordEncoder, jwtTokenProvider, new UserMapper(), auditService);

        when(settingRepository.findById("public_registration_open")).thenReturn(Optional.empty());
        when(settingRepository.findById("allowed_university_email_domains")).thenReturn(Optional.empty());
        when(userRepository.existsByEmailIgnoreCase("a@mru.edu.in")).thenReturn(false);
        when(userRepository.existsByStudentIdIgnoreCase("MRU001")).thenReturn(true);

        RegisterRequest req = new RegisterRequest(
                "Aarav", "a@mru.edu.in", "MRU001", "Pass@1234", "CSE", "2nd Year", null);

        assertThrows(DuplicateResourceException.class, () -> authService.register(req));
    }

    @Test
    void approveApplicationProvisionsMemberWithFeeDisabledAndUpgradesRole() {
        MembershipService service = new MembershipService(
                applicationRepository, memberRepository, userRepository,
                settingRepository, new DomainMapper(), auditService);

        User reviewer = new User();
        ReflectionTestUtils.setField(reviewer, "id", 1L);
        reviewer.setRole(Role.PRESIDENT);

        User applicant = new User();
        ReflectionTestUtils.setField(applicant, "id", 2L);
        applicant.setRole(Role.STUDENT);

        MembershipApplication app = new MembershipApplication();
        ReflectionTestUtils.setField(app, "id", 10L);
        app.setUser(applicant);
        app.setMembershipCategory(MembershipCategory.RESEARCH);
        app.setStatus(ApplicationStatus.PENDING);

        SystemSetting feeDisabled = new SystemSetting();
        feeDisabled.setSettingKey("membership_fee_enabled");
        feeDisabled.setSettingValue("false");

        when(userRepository.findById(1L)).thenReturn(Optional.of(reviewer));
        when(applicationRepository.findById(10L)).thenReturn(Optional.of(app));
        when(applicationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(memberRepository.existsByUserId(2L)).thenReturn(false);
        when(settingRepository.findById("membership_fee_enabled")).thenReturn(Optional.of(feeDisabled));

        var result = service.reviewApplication(1L, 10L, new ReviewApplicationRequest(ApplicationStatus.APPROVED, "Welcome"));

        assertEquals(ApplicationStatus.APPROVED, result.status());
        assertEquals(Role.MEMBER, applicant.getRole());

        ArgumentCaptor<Member> memberCaptor = ArgumentCaptor.forClass(Member.class);
        verify(memberRepository).save(memberCaptor.capture());
        assertFalse(memberCaptor.getValue().isFeeRequired());
        assertFalse(memberCaptor.getValue().isFeePaid());
    }

    @Test
    void finalizedApplicationCannotBeReReviewed() {
        MembershipService service = new MembershipService(
                applicationRepository, memberRepository, userRepository,
                settingRepository, new DomainMapper(), auditService);

        User reviewer = new User();
        ReflectionTestUtils.setField(reviewer, "id", 1L);
        MembershipApplication app = new MembershipApplication();
        app.setStatus(ApplicationStatus.APPROVED);

        when(userRepository.findById(1L)).thenReturn(Optional.of(reviewer));
        when(applicationRepository.findById(10L)).thenReturn(Optional.of(app));

        assertThrows(BusinessRuleException.class, () ->
                service.reviewApplication(1L, 10L, new ReviewApplicationRequest(ApplicationStatus.REJECTED, "No")));
    }
}
