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
        boolean active,
        String avatarUrl
) {
    public UserSummaryDto(
            Long id,
            String fullName,
            String email,
            String studentId,
            String department,
            String academicYear,
            String phone,
            Role role,
            boolean active) {
        this(id, fullName, email, studentId, department, academicYear, phone, role, active, null);
    }
}
