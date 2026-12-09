package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.ResourceDto;
import edu.mru.quantanova.dto.content.ContentDtos.ResourceRequest;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.security.CustomUserDetails;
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
@RequestMapping("/api/v1/resources")
@Tag(name = "Resources", description = "Learning guides, tutorials, papers, and member-only materials")
public class ResourceController {

    private final ContentService contentService;

    public ResourceController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List published learning resources (filters members-only items for public callers)")
    public ResponseEntity<ApiResponse<PagedResponse<ResourceDto>>> list(
            @AuthenticationPrincipal CustomUserDetails principal,
            @RequestParam(required = false) String domainSlug,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        boolean includeMembersOnly = principal != null
                && (principal.getRole() == Role.MEMBER || principal.getRole().isAdmin());
        return ResponseEntity.ok(ApiResponse.ok(
                "Resources loaded", contentService.listResources(true, domainSlug, includeMembersOnly, q, pageable)));
    }

    @GetMapping("/admin")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "List all learning resources including unpublished items (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<ResourceDto>>> listAdmin(
            @RequestParam(required = false) String domainSlug,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Admin resources loaded", contentService.listResources(false, domainSlug, true, q, pageable)));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Create a learning resource (Admin)")
    public ResponseEntity<ApiResponse<ResourceDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody ResourceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Resource created", contentService.createResource(principal.getUserId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Update a learning resource (Admin)")
    public ResponseEntity<ApiResponse<ResourceDto>> update(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody ResourceRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Resource updated", contentService.updateResource(principal.getUserId(), id, request)));
    }

    @PatchMapping("/{id}/publish")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Publish or unpublish a resource (Admin)")
    public ResponseEntity<ApiResponse<ResourceDto>> setPublished(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @RequestParam boolean published) {
        return ResponseEntity.ok(ApiResponse.ok(
                published ? "Resource published" : "Resource unpublished",
                contentService.setResourcePublished(principal.getUserId(), id, published)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'TECHNICAL_CONTENT_MANAGE')")
    @Operation(summary = "Delete a learning resource (Admin)")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        contentService.deleteResource(principal.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Resource deleted", null));
    }
}
