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
    @Operation(summary = "List achievements with optional category filter")
    public ResponseEntity<ApiResponse<PagedResponse<AchievementDto>>> list(
            @RequestParam(required = false) String category,
            @PageableDefault(size = 20, sort = "achievedDate") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Achievements loaded", contentService.listAchievements(category, pageable)));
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
}
