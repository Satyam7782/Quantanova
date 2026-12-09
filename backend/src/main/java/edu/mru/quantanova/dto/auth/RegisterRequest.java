package edu.mru.quantanova.dto.auth;

import edu.mru.quantanova.validation.UniversityEmail;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 120)
        String fullName,

        @NotBlank(message = "Email is required")
        @UniversityEmail
        String email,

        @NotBlank(message = "Student ID is required")
        @Size(min = 4, max = 40)
        String studentId,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
        String password,

        @NotBlank(message = "Department is required")
        @Size(max = 100)
        String department,

        @NotBlank(message = "Academic year is required")
        @Size(max = 30)
        String academicYear,

        @Size(max = 25)
        String phone
) {}
