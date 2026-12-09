package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateUserRoleRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.UpdateProfileRequest;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.UserMapper;
import edu.mru.quantanova.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final AuditService auditService;

    public UserService(UserRepository userRepository, UserMapper userMapper, AuditService auditService) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return userMapper.toSummaryDto(user);
    }

    @Transactional
    public UserSummaryDto updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setFullName(request.fullName().trim());
        user.setDepartment(request.department().trim());
        user.setAcademicYear(request.academicYear().trim());
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        User saved = userRepository.save(user);
        auditService.record(saved, "PROFILE_UPDATED", "users", saved.getId().toString(), null);
        return userMapper.toSummaryDto(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummaryDto> listUsers(Pageable pageable) {
        Page<UserSummaryDto> page = userRepository.findAll(pageable).map(userMapper::toSummaryDto);
        return PagedResponse.from(page);
    }

    @Transactional
    public UserSummaryDto updateRoleAndStatus(Long actorId, Long targetUserId, UpdateUserRoleRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));

        if (actor.getId().equals(target.getId()) && !request.active()) {
            throw new BusinessRuleException("SELF_DEACTIVATION_BLOCKED", "Administrators cannot deactivate their own account");
        }

        target.setRole(request.role());
        target.setActive(request.active());
        User saved = userRepository.save(target);
        auditService.record(actor, "USER_ROLE_UPDATED", "users", saved.getId().toString(),
                "{\"role\":\"" + request.role().name() + "\",\"active\":" + request.active() + "}");
        return userMapper.toSummaryDto(saved);
    }
}
