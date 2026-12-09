package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.content.ContentDtos.AnnouncementDto;
import edu.mru.quantanova.dto.content.ContentDtos.AnnouncementRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.ContentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/announcements")
@Tag(name = "Announcements", description = "Published club announcements and bulletins")
public class AnnouncementController {

    private final ContentService contentService;

    public AnnouncementController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List active published announcements")
    public ResponseEntity<ApiResponse<List<AnnouncementDto>>> listActive() {
        return ResponseEntity.ok(ApiResponse.ok("Announcements loaded", contentService.listActiveAnnouncements()));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'ANNOUNCEMENTS_MANAGE')")
    @Operation(summary = "Create an announcement (Admin)")
    public ResponseEntity<ApiResponse<AnnouncementDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody AnnouncementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Announcement created", contentService.createAnnouncement(principal.getUserId(), request)));
    }
}
