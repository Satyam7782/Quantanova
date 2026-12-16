package edu.mru.quantanova.service;

import edu.mru.quantanova.exception.BusinessRuleException;
import java.awt.image.BufferedImage;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

/**
 * Shared security validator for file uploads across local disk and S3/R2 backends.
 */
final class UploadValidator {

    static final Set<String> ALLOWED_FOLDERS = Set.of("posters", "committee", "gallery", "resources", "projects", "avatars");
    static final Pattern SAFE_STORED_FILENAME = Pattern.compile(
            "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp|pdf|mp4|webm)$");
    static final String FILES_URL_PREFIX = "/api/v1/uploads/files/";

    private static final int MAX_IMAGE_DIMENSION = 8192;
    private static final long MAX_IMAGE_PIXELS = 67_108_864L;
    private static final int SUBSAMPLED_VERIFY_MAX_EDGE = 1024;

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

    private final long maxImageBytes;
    private final long maxDocBytes;
    private final long maxVideoBytes;

    UploadValidator(long maxImageSizeMb, long maxDocSizeMb, long maxVideoSizeMb) {
        this.maxImageBytes = Math.max(1L, maxImageSizeMb) * 1024L * 1024L;
        this.maxDocBytes = Math.max(1L, maxDocSizeMb) * 1024L * 1024L;
        this.maxVideoBytes = Math.max(1L, maxVideoSizeMb) * 1024L * 1024L;
    }

    static String validateFolder(String folder) {
        String clean = folder != null ? folder.trim().toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_FOLDERS.contains(clean)) {
            throw new BusinessRuleException("INVALID_UPLOAD_FOLDER", "Unsupported upload folder");
        }
        return clean;
    }

    static String[] parseStoredLocationUrl(String urlOrPath) {
        if (urlOrPath == null || !urlOrPath.startsWith(FILES_URL_PREFIX)) {
            return null;
        }
        String suffix = urlOrPath.substring(FILES_URL_PREFIX.length());
        String[] parts = suffix.split("/", 2);
        if (parts.length != 2 || !ALLOWED_FOLDERS.contains(parts[0])
                || !SAFE_STORED_FILENAME.matcher(parts[1]).matches()) {
            return null;
        }
        return parts;
    }

    String validateAndDetectMime(String safeFolder, MultipartFile file) {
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
        return detectedMime;
    }

    static String extensionForMime(String mime) {
        return EXTENSION_FOR_MIME.get(mime);
    }

    static Resource boundedInputStreamResource(InputStream raw, long sliceLength) {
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

    private long maxSizeForMime(String mime) {
        if ("application/pdf".equals(mime)) return maxDocBytes;
        if (mime != null && mime.startsWith("video/")) return maxVideoBytes;
        return maxImageBytes;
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

    private void validateDecodableImage(MultipartFile file) {
        if (file.getSize() > maxImageBytes) {
            throw new BusinessRuleException(
                    "FILE_TOO_LARGE",
                    "Image exceeds maximum permitted limit of " + (maxImageBytes / (1024 * 1024)) + " MB");
        }
        ImageReader reader = null;
        try (InputStream is = file.getInputStream();
             ImageInputStream iis = ImageIO.createImageInputStream(is)) {
            if (iis == null) {
                throw new BusinessRuleException("INVALID_IMAGE_PAYLOAD", "Image file could not be structurally decoded");
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(iis);
            if (!readers.hasNext()) {
                throw new BusinessRuleException("INVALID_IMAGE_PAYLOAD", "Image file could not be structurally decoded");
            }
            reader = readers.next();
            reader.setInput(iis, true, true);

            int width = reader.getWidth(0);
            int height = reader.getHeight(0);
            long totalPixels = (long) width * (long) height;
            if (width <= 0 || height <= 0
                    || width > MAX_IMAGE_DIMENSION
                    || height > MAX_IMAGE_DIMENSION
                    || totalPixels > MAX_IMAGE_PIXELS) {
                throw new BusinessRuleException(
                        "INVALID_IMAGE_DIMENSIONS",
                        "Image dimensions exceed permitted safety bounds (" + MAX_IMAGE_DIMENSION + "x" + MAX_IMAGE_DIMENSION + ")");
            }

            ImageReadParam param = reader.getDefaultReadParam();
            int maxEdge = Math.max(width, height);
            int step = Math.max(1, (int) Math.ceil((double) maxEdge / SUBSAMPLED_VERIFY_MAX_EDGE));
            if (step > 1) {
                param.setSourceSubsampling(step, step, 0, 0);
            }
            BufferedImage img = reader.read(0, param);
            if (img == null || img.getWidth() <= 0 || img.getHeight() <= 0) {
                throw new BusinessRuleException("INVALID_IMAGE_PAYLOAD", "Image file could not be structurally decoded");
            }
        } catch (BusinessRuleException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessRuleException("INVALID_IMAGE_PAYLOAD", "Image file could not be structurally decoded");
        } finally {
            if (reader != null) {
                reader.dispose();
            }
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
            case "posters", "committee", "projects", "avatars" -> detected.startsWith("image/");
            case "resources" -> "application/pdf".equals(detected) || detected.startsWith("image/");
            case "gallery" -> detected.startsWith("image/") || detected.startsWith("video/");
            default -> false;
        };

        if (!folderAllows) {
            throw new BusinessRuleException(
                    "DISALLOWED_MEDIA_TYPE",
                    "Media type " + detected + " is not permitted in folder " + folder);
        }

        if (declaredMime != null && !declaredMime.isBlank()) {
            String normalizedDeclared = "image/jpg".equalsIgnoreCase(declaredMime) ? "image/jpeg" : declaredMime;
            if (!normalizedDeclared.equalsIgnoreCase(detected) && !"application/octet-stream".equalsIgnoreCase(normalizedDeclared)) {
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
}
