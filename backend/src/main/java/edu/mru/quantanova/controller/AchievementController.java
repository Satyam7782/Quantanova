package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.AchievementDto;
import edu.mru.quantanova.dto.content.ContentDtos.AchievementRequest;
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
@RequestMapping("/api/v1/achievements")
@Tag(name = "Achievements", description = "Club and student milestones and awards")
public class AchievementController {

    private final ContentService contentService;

    public AchievementController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List published achievements with optional category filter")
    public ResponseEntity<ApiResponse<PagedResponse<AchievementDto>>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "achievedDate") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Achievements loaded", contentService.listAchievements(true, category, q, pageable)));
    }

    @GetMapping("/admin")
    @PreAuthorize("@perm.has(authentication, 'ANNOUNCEMENTS_MANAGE')")
    @Operation(summary = "List all achievements including unpublished entries (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<AchievementDto>>> listAdmin(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "achievedDate") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Admin achievements loaded", contentService.listAchievements(false, category, q, pageable)));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'ANNOUNCEMENTS_MANAGE')")
    @Operation(summary = "Record a club achievement (Admin)")
    public ResponseEntity<ApiResponse<AchievementDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody AchievementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Achievement created", contentService.createAchievement(principal.getUserId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'ANNOUNCEMENTS_MANAGE')")
    @Operation(summary = "Edit an achievement (Admin)")
    public ResponseEntity<ApiResponse<AchievementDto>> update(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody AchievementRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Achievement updated", contentService.updateAchievement(principal.getUserId(), id, request)));
    }

    @PatchMapping("/{id}/publish")
    @PreAuthorize("@perm.has(authentication, 'ANNOUNCEMENTS_MANAGE')")
    @Operation(summary = "Publish or unpublish an achievement (Admin)")
    public ResponseEntity<ApiResponse<AchievementDto>> setPublished(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @RequestParam boolean published) {
        return ResponseEntity.ok(ApiResponse.ok(
                published ? "Achievement published" : "Achievement unpublished",
                contentService.setAchievementPublished(principal.getUserId(), id, published)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'ANNOUNCEMENTS_MANAGE')")
    @Operation(summary = "Delete an achievement (Admin)")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        contentService.deleteAchievement(principal.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Achievement deleted", null));
    }
}
