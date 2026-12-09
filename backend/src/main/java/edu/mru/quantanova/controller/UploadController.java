package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.service.AuditService;
import edu.mru.quantanova.service.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/uploads")
@Tag(name = "Media Uploads", description = "Validated configurable file uploads and local file delivery")
public class UploadController {

    private final StorageService storageService;
    private final AuditService auditService;
    private final UserRepository userRepository;

    public UploadController(StorageService storageService, AuditService auditService, UserRepository userRepository) {
        this.storageService = storageService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    @PostMapping(value = "/{folder}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload validated image, document, or video file to configurable storage")
    public ResponseEntity<ApiResponse<UploadFileResponse>> upload(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String folder,
            @RequestParam("file") MultipartFile file) {
        Permission required = switch (folder.toLowerCase()) {
            case "posters" -> Permission.EVENTS_MANAGE;
            case "committee" -> Permission.COMMITTEE_MANAGE;
            case "gallery" -> Permission.GALLERY_MANAGE;
            case "projects", "resources" -> Permission.TECHNICAL_CONTENT_MANAGE;
            default -> Permission.SETTINGS_MANAGE;
        };
        if (principal == null || !RolePermissions.hasPermission(principal.getRole(), required)) {
            throw new AccessDeniedException("Missing upload permission for folder " + folder);
        }

        UploadFileResponse stored = storageService.store(folder, file);
        userRepository.findById(principal.getUserId()).ifPresent(actor ->
                auditService.record(actor, "FILE_UPLOADED", "storage", stored.url(),
                        "{\"folder\":\"" + stored.folder() + "\",\"size\":" + stored.sizeBytes() + "}"));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("File uploaded", stored));
    }

    @GetMapping("/files/{folder}/{filename}")
    @Operation(summary = "Serve stored uploaded media or document safely")
    public ResponseEntity<Resource> serveFile(
            @PathVariable String folder,
            @PathVariable String filename) {
        Resource resource = storageService.loadAsResource(folder, filename);
        MediaType mediaType = MediaTypeFactory.getMediaType(filename).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache())
                .contentType(mediaType)
                .body(resource);
    }
}
