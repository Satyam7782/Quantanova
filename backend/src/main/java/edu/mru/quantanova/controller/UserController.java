package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateUserRoleRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.UpdateProfileRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "Personal profile management and admin role assignment")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get authenticated user profile")
    public ResponseEntity<ApiResponse<UserSummaryDto>> myProfile(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok("Profile loaded", userService.getProfile(principal.getUserId())));
    }

    @PutMapping("/me")
    @Operation(summary = "Update authenticated user profile")
    public ResponseEntity<ApiResponse<UserSummaryDto>> updateMyProfile(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Profile updated",
                userService.updateProfile(principal.getUserId(), request)));
    }

    @GetMapping
    @PreAuthorize("@perm.has(authentication, 'USERS_MANAGE') or @perm.has(authentication, 'MEMBERS_READ')")
    @Operation(summary = "List users (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<UserSummaryDto>>> listUsers(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Users loaded", userService.listUsers(pageable)));
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("@perm.has(authentication, 'USERS_MANAGE')")
    @Operation(summary = "Assign role or active status (SUPER_ADMIN only)")
    public ResponseEntity<ApiResponse<UserSummaryDto>> updateUserRole(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "User updated",
                userService.updateRoleAndStatus(principal.getUserId(), id, request)));
    }
}
