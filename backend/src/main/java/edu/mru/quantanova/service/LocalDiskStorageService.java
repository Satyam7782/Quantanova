package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class LocalDiskStorageService implements StorageService {

    private static final Set<String> ALLOWED_FOLDERS = Set.of("posters", "committee", "gallery", "resources", "projects");
    private static final Pattern SAFE_STORED_FILENAME = Pattern.compile(
            "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp|pdf|mp4|webm)$");

    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final long MAX_DOC_BYTES = 10L * 1024 * 1024;
    private static final long MAX_VIDEO_BYTES = 20L * 1024 * 1024;
    private static final int MAX_IMAGE_DIMENSION = 8192;

    private static final List<String> BLOCKED_ACTIVE_MARKERS = List.of(
            "<script", "<svg", "<!doctype html", "<html", "<?php", "javascript:", "/javascript", "/js "
    );

    private static final Map<String, String> EXTENSION_FOR_MIME = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "application/pdf", ".pdf",
            "video/mp4", ".mp4",
            "video/webm", ".webm"
    );

    private final Path rootLocation;

    public LocalDiskStorageService(@Value("${app.storage.upload-dir:./uploads}") String uploadDir) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Override
    public UploadFileResponse store(String folder, MultipartFile file) {
        String safeFolder = validateFolder(folder);
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("EMPTY_FILE", "Uploaded file is empty");
        }
        String originalName = file.getOriginalFilename();
        if (originalName != null && (originalName.contains("\0") || originalName.contains(".."))) {
            throw new BusinessRuleException("INVALID_FILENAME", "Uploaded filename contains prohibited characters");
        }

        byte[] content = readBoundedSampleForValidation(file);
        String detectedMime = detectAllowedMime(safeFolder, file.getContentType(), content);
        long maxBytes = maxSizeForMime(detectedMime);
        if (file.getSize() > maxBytes) {
            throw new BusinessRuleException(
                    "FILE_TOO_LARGE",
                    "File exceeds maximum permitted limit of " + (maxBytes / (1024 * 1024)) + " MB");
        }

        if ("image/png".equals(detectedMime) || "image/jpeg".equals(detectedMime)) {
            validateDecodableImage(file);
        }
        rejectPolyglotOrActiveMarkers(content);

        String extension = EXTENSION_FOR_MIME.get(detectedMime);
        String storedName = UUID.randomUUID() + extension;

        try {
            Path folderPath = rootLocation.resolve(safeFolder).normalize();
            if (!folderPath.startsWith(rootLocation)) {
                throw new BusinessRuleException("INVALID_PATH", "Invalid storage path");
            }
            Files.createDirectories(folderPath);
            Path realRoot = rootLocation.toRealPath();
            Path realFolder = folderPath.toRealPath();
            if (!realFolder.startsWith(realRoot)) {
                throw new BusinessRuleException("INVALID_PATH", "Symlink escape rejected");
            }

            Path destination = realFolder.resolve(storedName).normalize();
            if (!destination.startsWith(realFolder)) {
                throw new BusinessRuleException("INVALID_PATH", "Invalid destination path");
            }

            try (InputStream is = file.getInputStream()) {
                Files.copy(is, destination, StandardCopyOption.REPLACE_EXISTING);
            }

            return new UploadFileResponse(
                    safeFolder,
                    storedName,
                    "/api/v1/uploads/files/" + safeFolder + "/" + storedName,
                    detectedMime,
                    file.getSize()
            );
        } catch (IOException ex) {
            throw new BusinessRuleException("STORAGE_WRITE_FAILED", "Failed to store uploaded file cleanly");
        }
    }

    @Override
    public Resource loadAsResource(String folder, String filename) {
        String safeFolder = validateFolder(folder);
        if (filename == null || !SAFE_STORED_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("File not found");
        }
        try {
            Path realRoot = rootLocation.toRealPath();
            Path filePath = realRoot.resolve(safeFolder).resolve(filename).normalize();
            if (!filePath.startsWith(realRoot) || !Files.exists(filePath) || Files.isSymbolicLink(filePath)) {
                throw new ResourceNotFoundException("File not found");
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not readable");
            }
            return resource;
        } catch (IOException ex) {
            throw new ResourceNotFoundException("File not found");
        }
    }

    @Override
    public void deleteIfStoredLocally(String urlOrPath) {
        if (urlOrPath == null || !urlOrPath.startsWith("/api/v1/uploads/files/")) {
            return;
        }
        String suffix = urlOrPath.substring("/api/v1/uploads/files/".length());
        String[] parts = suffix.split("/", 2);
        if (parts.length != 2 || !ALLOWED_FOLDERS.contains(parts[0])
                || !SAFE_STORED_FILENAME.matcher(parts[1]).matches()) {
            return;
        }
        try {
            if (!Files.exists(rootLocation)) {
                return;
            }
            Path realRoot = rootLocation.toRealPath();
            Path target = realRoot.resolve(parts[0]).resolve(parts[1]).normalize();
            if (target.startsWith(realRoot) && !Files.isSymbolicLink(target)) {
                Files.deleteIfExists(target);
            }
        } catch (IOException ignored) {
            // Non-fatal cleanup best-effort
        }
    }

    private static String validateFolder(String folder) {
        String clean = folder != null ? folder.trim().toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_FOLDERS.contains(clean)) {
            throw new BusinessRuleException("INVALID_UPLOAD_FOLDER", "Unsupported upload folder");
        }
        return clean;
    }

    private static byte[] readBoundedSampleForValidation(MultipartFile file) {
        int cap = 8192;
        try (InputStream is = file.getInputStream()) {
            byte[] buf = new byte[cap];
            int total = 0;
            int read;
            while (total < cap && (read = is.read(buf, total, cap - total)) != -1) {
                total += read;
            }
            if (total <= 0) return new byte[0];
            byte[] actual = new byte[total];
            System.arraycopy(buf, 0, actual, 0, total);
            return actual;
        } catch (IOException e) {
            throw new BusinessRuleException("UNREADABLE_FILE", "Could not read uploaded file");
        }
    }

    private static void validateDecodableImage(MultipartFile file) {
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new BusinessRuleException("FILE_TOO_LARGE", "Image exceeds maximum permitted limit of 5 MB");
        }
        try (InputStream is = new ByteArrayInputStream(file.getBytes())) {
            BufferedImage img = ImageIO.read(is);
            if (img == null || img.getWidth() <= 0 || img.getHeight() <= 0
                    || img.getWidth() > MAX_IMAGE_DIMENSION || img.getHeight() > MAX_IMAGE_DIMENSION) {
                throw new BusinessRuleException("INVALID_IMAGE_PAYLOAD", "Image file could not be structurally decoded");
            }
        } catch (IOException ex) {
            throw new BusinessRuleException("INVALID_IMAGE_PAYLOAD", "Image file could not be structurally decoded");
        }
    }

    private static void rejectPolyglotOrActiveMarkers(byte[] sampleBytes) {
        String ascii = new String(sampleBytes, StandardCharsets.ISO_8859_1).toLowerCase(Locale.ROOT);
        for (String marker : BLOCKED_ACTIVE_MARKERS) {
            if (ascii.contains(marker)) {
                throw new BusinessRuleException(
                        "MALICIOUS_FILE_CONTENT",
                        "File contains disallowed active or embedded script signatures");
            }
        }
    }

    private static String detectAllowedMime(String folder, String declaredMime, byte[] b) {
        String detected = detectMagicBytes(b);
        if (detected == null) {
            throw new BusinessRuleException("UNSUPPORTED_FILE_TYPE", "Unsupported or unrecognized binary file signature");
        }

        boolean folderAllows = switch (folder) {
            case "posters", "committee", "projects" -> detected.startsWith("image/");
            case "resources" -> "application/pdf".equals(detected) || detected.startsWith("image/");
            case "gallery" -> detected.startsWith("image/") || detected.startsWith("video/");
            default -> false;
        };

        if (!folderAllows) {
            throw new BusinessRuleException(
                    "DISALLOWED_MEDIA_TYPE",
                    "Media type " + detected + " is not permitted in folder " + folder);
        }

        if (declaredMime != null && !declaredMime.isBlank() && !declaredMime.equalsIgnoreCase(detected)) {
            if (!"application/octet-stream".equalsIgnoreCase(declaredMime)) {
                throw new BusinessRuleException("MIME_MISMATCH", "Declared content type does not match file signature");
            }
        }
        return detected;
    }

    private static String detectMagicBytes(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "image/png";
        }
        if (b.length >= 16 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P'
                && b[12] == 'V' && b[13] == 'P' && b[14] == '8') {
            return "image/webp";
        }
        if (b.length >= 7 && b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F' && b[4] == '-'
                && (b[5] == '1' || b[5] == '2') && b[6] == '.') {
            return "application/pdf";
        }
        if (b.length >= 8 && b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p') {
            return "video/mp4";
        }
        if (b.length >= 4 && (b[0] & 0xFF) == 0x1A && b[1] == 0x45 && (b[2] & 0xFF) == 0xDF && (b[3] & 0xFF) == 0xA3) {
            return "video/webm";
        }
        return null;
    }

    private static long maxSizeForMime(String mime) {
        if (mime.startsWith("video/")) return MAX_VIDEO_BYTES;
        if ("application/pdf".equals(mime)) return MAX_DOC_BYTES;
        return MAX_IMAGE_BYTES;
    }
}
