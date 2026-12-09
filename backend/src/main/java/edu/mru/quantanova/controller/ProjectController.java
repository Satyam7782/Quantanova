package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.ProjectDto;
import edu.mru.quantanova.dto.content.ContentDtos.ProjectRequest;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.service.ContentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/projects")
@Tag(name = "Projects", description = "Student projects and research showcases")
public class ProjectController {

    private final ContentService contentService;

    public ProjectController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List published public projects with optional domain, status, or search filter")
    public ResponseEntity<ApiResponse<PagedResponse<ProjectDto>>> list(
            @RequestParam(required = false) String domainSlug,
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Projects loaded", contentService.listProjects(true, domainSlug, status, q, pageable)));
    }

    @GetMapping("/admin")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "List all projects including unpublished submissions (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<ProjectDto>>> listAdmin(
            @RequestParam(required = false) String domainSlug,
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Admin projects loaded", contentService.listProjects(false, domainSlug, status, q, pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get project details by ID (published only for public callers)")
    public ResponseEntity<ApiResponse<ProjectDto>> get(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        boolean includeUnpublished = principal != null
                && RolePermissions.hasPermission(principal.getRole(), Permission.TECHNICAL_CONTENT_MANAGE);
        return ResponseEntity.ok(ApiResponse.ok("Project loaded", contentService.getProject(id, includeUnpublished)));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE') or hasAnyRole('STUDENT','MEMBER')")
    @Operation(summary = "Submit or create a project")
    public ResponseEntity<ApiResponse<ProjectDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Project submitted", contentService.createProject(principal.getUserId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Update a project (Admin)")
    public ResponseEntity<ApiResponse<ProjectDto>> update(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Project updated", contentService.updateProject(principal.getUserId(), id, request)));
    }

    @PatchMapping("/{id}/publish")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Publish or unpublish a project (Admin)")
    public ResponseEntity<ApiResponse<ProjectDto>> setPublished(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @RequestParam boolean published) {
        return ResponseEntity.ok(ApiResponse.ok(
                published ? "Project published" : "Project unpublished",
                contentService.setProjectPublished(principal.getUserId(), id, published)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Delete a project (Admin)")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        contentService.deleteProject(principal.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Project deleted", null));
    }
}
