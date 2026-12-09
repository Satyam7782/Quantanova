package edu.mru.quantanova.dto;

import edu.mru.quantanova.entity.enums.Role;

public record UserSummaryDto(
        Long id,
        String fullName,
        String email,
        String studentId,
        String department,
        String academicYear,
        String phone,
        Role role,
        boolean active
) {}
