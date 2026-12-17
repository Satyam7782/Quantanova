package edu.mru.quantanova.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.entity.LearningResource;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.exception.UnauthorizedException;
import edu.mru.quantanova.repository.LearningResourceRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.service.AuditService;
import edu.mru.quantanova.service.StorageService;
import edu.mru.quantanova.service.StorageService.StorageRangeSlice;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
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
    private LearningResourceRepository learningResourceRepository;

    @Value("${app.storage.uploads-enabled:true}")
    private boolean uploadsEnabled = true;

    public UploadController(StorageService storageService, AuditService auditService, UserRepository userRepository) {
        this.storageService = storageService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    @Autowired(required = false)
    public void setLearningResourceRepository(LearningResourceRepository learningResourceRepository) {
        this.learningResourceRepository = learningResourceRepository;
    }

    @PostMapping(value = "/{folder}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload validated image, document, or video file to configurable storage")
    public ResponseEntity<ApiResponse<UploadFileResponse>> upload(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String folder,
            @RequestParam("file") MultipartFile file) {
        if ("avatars".equalsIgnoreCase(folder)) {
            if (principal == null) {
                throw new AccessDeniedException("Authentication required to upload profile avatar");
            }
        } else {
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
        }
        if (!uploadsEnabled) {
            throw new BusinessRuleException(
                    "UPLOADS_DISABLED_EPHEMERAL_STORAGE",
                    "Production file uploads are currently disabled because temporary local storage is ephemeral. Please provide an external HTTPS media URL or configure persistent storage.");
        }

        UploadFileResponse stored = storageService.store(folder, file);
        userRepository.findById(principal.getUserId()).ifPresent(actor ->
                auditService.record(actor, "FILE_UPLOADED", "storage", stored.url(),
                        serializeUploadAuditDetails(stored.folder(), stored.sizeBytes())));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("File uploaded", stored));
    }

    private static final ObjectMapper AUDIT_DETAILS_MAPPER = new ObjectMapper();

    private static String serializeUploadAuditDetails(String folder, long sizeBytes) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("folder", folder);
        details.put("size", sizeBytes);
        try {
            return AUDIT_DETAILS_MAPPER.writeValueAsString(details);
        } catch (JsonProcessingException ex) {
            return "{}";
        }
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
    private static final Set<String> PUBLIC_SHOWCASE_FOLDERS = Set.of("posters", "committee", "gallery", "projects", "avatars");
    private static final Pattern SAFE_UUID_FILENAME = Pattern.compile(
            "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp|pdf|mp4|webm)$");

    private record MediaPolicy(boolean publicAsset, CacheControl cacheControl) {}

    public ResponseEntity<Resource> serveFile(
            CustomUserDetails principal,
            String folder,
            String filename,
            String rangeHeader) throws IOException {
        return serveFile(principal, folder, filename, rangeHeader, HttpMethod.GET);
    }

    public ResponseEntity<Resource> serveFile(
            CustomUserDetails principal,
            String folder,
            String filename,
            String rangeHeader,
            HttpMethod httpMethod) throws IOException {
        return serveFile(principal, folder, filename, rangeHeader, null, httpMethod);
    }

    @RequestMapping(value = "/files/{folder}/{filename}", method = {RequestMethod.GET, RequestMethod.HEAD})
    @Operation(summary = "Serve stored uploaded media or document safely with privacy checks and HTTP Range support")
    public ResponseEntity<Resource> serveFile(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String folder,
            @PathVariable String filename,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatchHeader,
            HttpMethod httpMethod) throws IOException {
        MediaPolicy mediaPolicy = authorizeAndResolveMediaPolicy(folder, filename, principal);
        MediaType mediaType = resolveStrictMediaType(filename);
        ContentDisposition disposition = ("image".equals(mediaType.getType()) || "video".equals(mediaType.getType()))
                ? ContentDisposition.inline().filename(filename).build()
                : ContentDisposition.attachment().filename(filename).build();

        if (mediaPolicy.publicAsset()
                && (HttpMethod.GET.equals(httpMethod) || HttpMethod.HEAD.equals(httpMethod))
                && isIfNoneMatchSatisfied(ifNoneMatchHeader, filename)) {
            // Confirm object exists via metadata-only length lookup without downloading payload bytes.
            storageService.contentLength(folder, filename);
            ResponseEntity.BodyBuilder notModifiedBuilder = applyBaseMediaHeaders(
                    ResponseEntity.status(HttpStatus.NOT_MODIFIED), mediaPolicy, filename);
            return notModifiedBuilder.build();
        }

        if (HttpMethod.HEAD.equals(httpMethod) && (rangeHeader == null || rangeHeader.isBlank())) {
            long contentLength = storageService.contentLength(folder, filename);
            ResponseEntity.BodyBuilder headBuilder = applyMediaHeaders(
                    ResponseEntity.ok(), mediaPolicy, filename, disposition);
            return headBuilder
                    .contentLength(contentLength)
                    .contentType(mediaType)
                    .build();
        }

        if (rangeHeader != null && !rangeHeader.isBlank()) {
            long contentLength = storageService.contentLength(folder, filename);
            try {
                List<HttpRange> ranges = HttpRange.parseRanges(rangeHeader);
                if (!ranges.isEmpty()) {
                    HttpRange range = ranges.get(0);
                    long start = range.getRangeStart(contentLength);
                    long end = range.getRangeEnd(contentLength);
                    if (contentLength <= 0 || start < 0 || start >= contentLength || start > end) {
                        return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                                .header(HttpHeaders.CONTENT_RANGE, "bytes */" + contentLength)
                                .build();
                    }
                    long requestedEnd = Math.min(end, start + VIDEO_RANGE_CHUNK_BYTES - 1);
                    StorageRangeSlice slice = storageService.loadRange(folder, filename, contentLength, start, requestedEnd);
                    ResponseEntity.BodyBuilder rangeBuilder = applyMediaHeaders(
                            ResponseEntity.status(HttpStatus.PARTIAL_CONTENT), mediaPolicy, filename, disposition)
                            .header(HttpHeaders.CONTENT_RANGE,
                                    "bytes " + slice.rangeStart() + "-" + slice.rangeEnd() + "/" + slice.totalLength());
                    return rangeBuilder
                            .contentLength(slice.rangeEnd() - slice.rangeStart() + 1)
                            .contentType(mediaType)
                            .body(slice.resource());
                }
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                        .header(HttpHeaders.CONTENT_RANGE, "bytes */" + contentLength)
                        .build();
            }
        }

        Resource resource = storageService.loadAsResource(folder, filename);
        ResponseEntity.BodyBuilder okBuilder = applyMediaHeaders(
                ResponseEntity.ok(), mediaPolicy, filename, disposition);
        return okBuilder
                .contentType(mediaType)
                .body(resource);
    }

    private static ResponseEntity.BodyBuilder applyBaseMediaHeaders(
            ResponseEntity.BodyBuilder builder,
            MediaPolicy mediaPolicy,
            String filename) {
        builder.cacheControl(mediaPolicy.cacheControl())
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; sandbox");
        if (mediaPolicy.publicAsset()) {
            builder.eTag("\"" + filename + "\"");
        } else {
            builder.header(HttpHeaders.VARY, HttpHeaders.AUTHORIZATION);
        }
        return builder;
    }

    private static ResponseEntity.BodyBuilder applyMediaHeaders(
            ResponseEntity.BodyBuilder builder,
            MediaPolicy mediaPolicy,
            String filename,
            ContentDisposition disposition) {
        return applyBaseMediaHeaders(builder, mediaPolicy, filename)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString());
    }

    private static boolean isIfNoneMatchSatisfied(String ifNoneMatchHeader, String filename) {
        if (ifNoneMatchHeader == null || ifNoneMatchHeader.isBlank() || filename == null) {
            return false;
        }
        String quotedEtag = "\"" + filename + "\"";
        for (String rawCandidate : ifNoneMatchHeader.split(",")) {
            String candidate = rawCandidate.trim();
            if (candidate.isEmpty()) {
                continue;
            }
            if ("*".equals(candidate)) {
                return true;
            }
            if (candidate.startsWith("W/")) {
                candidate = candidate.substring(2).trim();
            }
            if (quotedEtag.equals(candidate) || filename.equals(candidate)) {
                return true;
            }
        }
        return false;
    }

    private MediaPolicy authorizeAndResolveMediaPolicy(
            String folder, String filename, CustomUserDetails principal) {
        if (filename == null || !SAFE_UUID_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("File not found");
        }
        String normalizedFolder = folder != null ? folder.trim().toLowerCase(Locale.ROOT) : "";
        if (PUBLIC_SHOWCASE_FOLDERS.contains(normalizedFolder)) {
            return new MediaPolicy(true, CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable());
        }
        if ("resources".equals(normalizedFolder)) {
            if (learningResourceRepository != null) {
                String path = "/api/v1/uploads/files/resources/" + filename;
                List<LearningResource> linked = learningResourceRepository.findByFilePath(path);
                if (!linked.isEmpty() && linked.stream().allMatch(r -> r.isPublished() && !r.isMembersOnly())) {
                    return new MediaPolicy(true, CacheControl.maxAge(300, TimeUnit.SECONDS).cachePublic().mustRevalidate());
                }
                if (principal == null) {
                    throw new UnauthorizedException("Authentication required to access restricted learning resources");
                }
                boolean hasUnpublishedOrUnattached = linked.isEmpty() || linked.stream().anyMatch(r -> !r.isPublished());
                if (hasUnpublishedOrUnattached
                        && !RolePermissions.hasPermission(principal.getRole(), Permission.TECHNICAL_CONTENT_MANAGE)) {
                    throw new AccessDeniedException("Only technical content managers can access unpublished resources");
                }
                boolean hasMembersOnly = linked.stream().anyMatch(LearningResource::isMembersOnly);
                if (hasMembersOnly && !(principal.getRole() == Role.MEMBER || principal.getRole().isAdmin())) {
                    throw new AccessDeniedException("Active membership required to access members-only resources");
                }
                return new MediaPolicy(false, CacheControl.noStore());
            }
        }
        if (principal == null) {
            throw new UnauthorizedException("Authentication required to access this file");
        }
        if (!RolePermissions.hasPermission(principal.getRole(), Permission.SETTINGS_MANAGE)
                && !RolePermissions.hasPermission(principal.getRole(), Permission.TECHNICAL_CONTENT_MANAGE)) {
            throw new AccessDeniedException("Insufficient permissions to access this file");
        }
        return new MediaPolicy(false, CacheControl.noStore());
    }

    private static MediaType resolveStrictMediaType(String filename) {
        String lower = filename != null ? filename.toLowerCase(Locale.ROOT) : "";
        int dot = lower.lastIndexOf('.');
        String ext = dot >= 0 ? lower.substring(dot) : "";
        return STRICT_MEDIA_TYPES.getOrDefault(ext, MediaType.APPLICATION_OCTET_STREAM);
    }
}
