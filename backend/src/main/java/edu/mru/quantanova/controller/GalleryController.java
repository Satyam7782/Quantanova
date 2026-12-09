package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.GalleryItemDto;
import edu.mru.quantanova.dto.content.ContentDtos.GalleryRequest;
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
@RequestMapping("/api/v1/gallery")
@Tag(name = "Gallery", description = "Categorized event media gallery")
public class GalleryController {

    private final ContentService contentService;

    public GalleryController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List gallery items with optional category, album, or media type filter")
    public ResponseEntity<ApiResponse<PagedResponse<GalleryItemDto>>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String albumName,
            @RequestParam(required = false) String mediaType,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Gallery loaded", contentService.listGallery(category, albumName, mediaType, pageable)));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'GALLERY_MANAGE')")
    @Operation(summary = "Add a gallery item (Admin)")
    public ResponseEntity<ApiResponse<GalleryItemDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody GalleryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Gallery item added", contentService.createGalleryItem(principal.getUserId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'GALLERY_MANAGE')")
    @Operation(summary = "Edit gallery item metadata (Admin)")
    public ResponseEntity<ApiResponse<GalleryItemDto>> update(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody GalleryRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Gallery item updated", contentService.updateGalleryItem(principal.getUserId(), id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'GALLERY_MANAGE')")
    @Operation(summary = "Delete a gallery item (Admin)")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        contentService.deleteGalleryItem(principal.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Gallery item deleted", null));
    }
}
