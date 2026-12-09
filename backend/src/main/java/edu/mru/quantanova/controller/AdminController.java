package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.admin.AdminDtos.AdminDashboardStatsDto;
import edu.mru.quantanova.dto.admin.AdminDtos.AuditLogDto;
import edu.mru.quantanova.dto.admin.AdminDtos.PublicConfigDto;
import edu.mru.quantanova.dto.admin.AdminDtos.SystemSettingDto;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateSettingRequest;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Administration", description = "Dashboard statistics, settings, audit logs, and CSV exports")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/public-config")
    @Operation(summary = "Public runtime configuration flags (fee status, registration status)")
    public ResponseEntity<ApiResponse<PublicConfigDto>> publicConfig() {
        return ResponseEntity.ok(ApiResponse.ok("Config loaded", adminService.getPublicConfig()));
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Live database statistics for authorized admins")
    public ResponseEntity<ApiResponse<AdminDashboardStatsDto>> dashboard() {
        return ResponseEntity.ok(ApiResponse.ok("Dashboard statistics loaded", adminService.getDashboardStats()));
    }

    @GetMapping("/settings")
    @PreAuthorize("@perm.has(authentication, 'SETTINGS_MANAGE') or hasRole('PRESIDENT')")
    @Operation(summary = "List system settings")
    public ResponseEntity<ApiResponse<List<SystemSettingDto>>> settings() {
        return ResponseEntity.ok(ApiResponse.ok("Settings loaded", adminService.listSettings()));
    }

    @PutMapping("/settings/{key}")
    @PreAuthorize("@perm.has(authentication, 'SETTINGS_MANAGE')")
    @Operation(summary = "Update a system setting (SUPER_ADMIN only)")
    public ResponseEntity<ApiResponse<SystemSettingDto>> updateSetting(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String key,
            @Valid @RequestBody UpdateSettingRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Setting updated", adminService.updateSetting(principal.getUserId(), key, request)));
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("@perm.has(authentication, 'AUDIT_LOGS_READ')")
    @Operation(summary = "View immutable audit logs with action, role, and target filters")
    public ResponseEntity<ApiResponse<PagedResponse<AuditLogDto>>> auditLogs(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String actorRole,
            @RequestParam(required = false) String targetEntity,
            @PageableDefault(size = 25) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Audit logs loaded", adminService.listAuditLogs(action, actorRole, targetEntity, pageable)));
    }

    @GetMapping(value = "/export/members", produces = "text/csv")
    @PreAuthorize("@perm.has(authentication, 'MEMBERS_READ')")
    @Operation(summary = "Export confirmed members directory as CSV")
    public ResponseEntity<String> exportMembers(@RequestParam(required = false) MemberStatus status) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=quantanova-members.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(adminService.exportMembersCsv(status));
    }
}
