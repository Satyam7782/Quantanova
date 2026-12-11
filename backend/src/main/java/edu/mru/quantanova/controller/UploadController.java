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
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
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

    private static final Map<String, MediaType> STRICT_MEDIA_TYPES = Map.of(
            ".jpg", MediaType.IMAGE_JPEG,
            ".png", MediaType.IMAGE_PNG,
            ".webp", MediaType.parseMediaType("image/webp"),
            ".pdf", MediaType.APPLICATION_PDF,
            ".mp4", MediaType.parseMediaType("video/mp4"),
            ".webm", MediaType.parseMediaType("video/webm")
    );

    private static final long VIDEO_RANGE_CHUNK_BYTES = 1024L * 1024L; // 1 MiB streaming slice

    @GetMapping("/files/{folder}/{filename}")
    @Operation(summary = "Serve stored uploaded media or document safely with HTTP Range support")
    public ResponseEntity<Resource> serveFile(
            @PathVariable String folder,
            @PathVariable String filename,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader) throws IOException {
        Resource resource = storageService.loadAsResource(folder, filename);
        MediaType mediaType = resolveStrictMediaType(filename);
        boolean isPdf = MediaType.APPLICATION_PDF.equals(mediaType);
        ContentDisposition disposition = (isPdf ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(filename)
                .build();

        if (rangeHeader != null && !rangeHeader.isBlank()) {
            try {
                List<HttpRange> ranges = HttpRange.parseRanges(rangeHeader);
                if (!ranges.isEmpty()) {
                    long contentLength = resource.contentLength();
                    HttpRange range = ranges.get(0);
                    long start = range.getRangeStart(contentLength);
                    long end = range.getRangeEnd(contentLength);
                    if (contentLength <= 0 || start < 0 || start >= contentLength || start > end) {
                        return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                                .header(HttpHeaders.CONTENT_RANGE, "bytes */" + contentLength)
                                .build();
                    }
                    long rangeEnd = Math.min(end, start + VIDEO_RANGE_CHUNK_BYTES - 1);
                    long sliceLength = rangeEnd - start + 1;
                    Resource sliceResource = slicedResource(resource, start, sliceLength);
                    return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                            .cacheControl(CacheControl.noCache())
                            .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                            .header(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + rangeEnd + "/" + contentLength)
                            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                            .header("X-Content-Type-Options", "nosniff")
                            .header("Content-Security-Policy", "default-src 'none'; sandbox")
                            .contentLength(sliceLength)
                            .contentType(mediaType)
                            .body(sliceResource);
                }
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                        .header(HttpHeaders.CONTENT_RANGE, "bytes */" + resource.contentLength())
                        .build();
            }
        }

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache())
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .contentType(mediaType)
                .body(resource);
    }

    private static Resource slicedResource(Resource source, long startOffset, long sliceLength) throws IOException {
        InputStream raw = source.getInputStream();
        try {
            raw.skipNBytes(startOffset);
        } catch (IOException ex) {
            raw.close();
            throw ex;
        }
        InputStream bounded = new FilterInputStream(raw) {
            private long remaining = sliceLength;

            @Override
            public int read() throws IOException {
                if (remaining <= 0) return -1;
                int b = super.read();
                if (b != -1) remaining--;
                return b;
            }

            @Override
            public int read(byte[] b, int off, int len) throws IOException {
                if (remaining <= 0) return -1;
                int n = super.read(b, off, (int) Math.min(len, remaining));
                if (n > 0) remaining -= n;
                return n;
            }
        };
        return new InputStreamResource(bounded) {
            @Override
            public long contentLength() {
                return sliceLength;
            }
        };
    }

    private static MediaType resolveStrictMediaType(String filename) {
        String lower = filename != null ? filename.toLowerCase(Locale.ROOT) : "";
        int dot = lower.lastIndexOf('.');
        String ext = dot >= 0 ? lower.substring(dot) : "";
        return STRICT_MEDIA_TYPES.getOrDefault(ext, MediaType.APPLICATION_OCTET_STREAM);
    }
}
