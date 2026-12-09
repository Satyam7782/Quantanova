package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.admin.AdminDtos.CreateAdminUserRequest;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateUserRoleRequest;
import edu.mru.quantanova.dto.auth.AuthDtos.AdminRecoveryTokenResponse;
import edu.mru.quantanova.dto.auth.AuthDtos.UpdateProfileRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.service.AuthService;
import edu.mru.quantanova.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "Personal profile management and admin role assignment")
public class UserController {

    private final UserService userService;
    private final AuthService authService;

    public UserController(UserService userService, AuthService authService) {
        this.userService = userService;
        this.authService = authService;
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

    @GetMapping("/permissions")
    @Operation(summary = "Get effective backend permissions for authenticated user")
    public ResponseEntity<ApiResponse<List<String>>> myPermissions(
            @AuthenticationPrincipal CustomUserDetails principal) {
        List<String> perms = RolePermissions.getPermissions(principal.getRole()).stream()
                .map(Enum::name)
                .sorted()
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Permissions loaded", perms));
    }

    @GetMapping
    @PreAuthorize("@perm.has(authentication, 'USERS_MANAGE') or @perm.has(authentication, 'MEMBERS_READ')")
    @Operation(summary = "List users (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<UserSummaryDto>>> listUsers(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Users loaded", userService.listUsers(pageable)));
    }

    @PostMapping("/admin")
    @PreAuthorize("@perm.has(authentication, 'USERS_MANAGE')")
    @Operation(summary = "Create an administrator account (SUPER_ADMIN only)")
    public ResponseEntity<ApiResponse<UserSummaryDto>> createAdmin(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody CreateAdminUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Administrator account created",
                userService.createAdminUser(principal.getUserId(), request)));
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

    @PostMapping("/{id}/recovery-token")
    @PreAuthorize("@perm.has(authentication, 'USERS_MANAGE')")
    @Operation(summary = "Issue a single-use 15-minute assisted password recovery token (SUPER_ADMIN only)")
    public ResponseEntity<ApiResponse<AdminRecoveryTokenResponse>> issueAssistedRecoveryToken(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Single-use 15-minute recovery token issued for verified user handoff",
                authService.issueAdminAssistedRecoveryToken(principal.getUserId(), id)));
    }
}
