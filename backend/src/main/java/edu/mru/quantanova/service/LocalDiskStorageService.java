package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.Environment;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalDiskStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalDiskStorageService.class);

    private static final long DEFAULT_MAX_IMAGE_MB = 100L;
    private static final long DEFAULT_MAX_DOC_MB = 10L;
    private static final long DEFAULT_MAX_VIDEO_MB = 500L;
    private static final long DEFAULT_MIN_FREE_MB = 100L;

    private final Path rootLocation;
    private final UploadValidator validator;
    private final long minFreeSpaceBytes;

    @Autowired(required = false)
    private Environment environment;

    @Value("${app.storage.uploads-enabled:true}")
    private boolean uploadsEnabled = true;

    public LocalDiskStorageService(String uploadDir) {
        this(uploadDir, DEFAULT_MAX_IMAGE_MB, DEFAULT_MAX_DOC_MB, DEFAULT_MAX_VIDEO_MB, DEFAULT_MIN_FREE_MB);
    }

    @Autowired
    public LocalDiskStorageService(
            @Value("${app.storage.upload-dir:./uploads}") String uploadDir,
            @Value("${app.storage.max-image-size-mb:100}") long maxImageSizeMb,
            @Value("${app.storage.max-doc-size-mb:10}") long maxDocSizeMb,
            @Value("${app.storage.max-video-size-mb:500}") long maxVideoSizeMb,
            @Value("${app.storage.min-free-space-mb:100}") long minFreeSpaceMb) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.validator = new UploadValidator(maxImageSizeMb, maxDocSizeMb, maxVideoSizeMb);
        this.minFreeSpaceBytes = Math.max(0L, minFreeSpaceMb) * 1024L * 1024L;
    }

    @PostConstruct
    void warnIfEphemeralProdStorage() {
        if (environment != null && Arrays.asList(environment.getActiveProfiles()).contains("prod")) {
            log.warn("STORAGE_TYPE=local is active in production under {}. Local disk storage on Render Free is temporary/ephemeral and uploaded files will not persist across restarts (UPLOADS_ENABLED={}).",
                    rootLocation, uploadsEnabled);
        }
    }

    @Override
    public UploadFileResponse store(String folder, MultipartFile file) {
        String safeFolder = UploadValidator.validateFolder(folder);
        String detectedMime = validator.validateAndDetectMime(safeFolder, file);

        String extension = UploadValidator.extensionForMime(detectedMime);
        String storedName = UUID.randomUUID() + extension;

        Path tempPart = null;
        Path destination = null;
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

            long usableSpace = Files.getFileStore(realFolder).getUsableSpace();
            long requiredBytes = Math.max(0L, file.getSize()) + minFreeSpaceBytes;
            if (usableSpace < requiredBytes) {
                throw new BusinessRuleException(
                        "INSUFFICIENT_STORAGE",
                        "Insufficient server disk space available to safely store this upload");
            }

            destination = realFolder.resolve(storedName).normalize();
            if (!destination.startsWith(realFolder)) {
                throw new BusinessRuleException("INVALID_PATH", "Invalid destination path");
            }
            tempPart = realFolder.resolve(storedName + ".part").normalize();

            try (InputStream is = file.getInputStream()) {
                Files.copy(is, tempPart, StandardCopyOption.REPLACE_EXISTING);
            }
            try {
                Files.move(tempPart, destination, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException ex) {
                Files.move(tempPart, destination, StandardCopyOption.REPLACE_EXISTING);
            }

            return new UploadFileResponse(
                    safeFolder,
                    storedName,
                    UploadValidator.FILES_URL_PREFIX + safeFolder + "/" + storedName,
                    detectedMime,
                    file.getSize()
            );
        } catch (IOException ex) {
            if (destination != null) {
                try {
                    Files.deleteIfExists(destination);
                } catch (IOException ignored) {}
            }
            throw new BusinessRuleException("STORAGE_WRITE_FAILED", "Failed to store uploaded file cleanly");
        } finally {
            if (tempPart != null) {
                try {
                    Files.deleteIfExists(tempPart);
                } catch (IOException ignored) {}
            }
        }
    }

    @Override
    public Resource loadAsResource(String folder, String filename) {
        String safeFolder = UploadValidator.validateFolder(folder);
        if (filename == null || !UploadValidator.SAFE_STORED_FILENAME.matcher(filename).matches()) {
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
    public long contentLength(String folder, String filename) throws IOException {
        return loadAsResource(folder, filename).contentLength();
    }

    @Override
    public StorageRangeSlice loadRange(String folder, String filename, long start, long end) throws IOException {
        Resource resource = loadAsResource(folder, filename);
        long totalLength = resource.contentLength();
        return sliceFromResource(resource, totalLength, start, end);
    }

    @Override
    public StorageRangeSlice loadRange(String folder, String filename, long totalLength, long start, long end)
            throws IOException {
        Resource resource = loadAsResource(folder, filename);
        return sliceFromResource(resource, totalLength, start, end);
    }

    private static StorageRangeSlice sliceFromResource(Resource resource, long totalLength, long start, long end)
            throws IOException {
        long clampedEnd = Math.min(end, Math.max(0L, totalLength - 1));
        long sliceLength = Math.max(0L, clampedEnd - start + 1);
        InputStream raw = resource.getInputStream();
        try {
            raw.skipNBytes(start);
        } catch (IOException ex) {
            raw.close();
            throw ex;
        }
        return new StorageRangeSlice(
                UploadValidator.boundedInputStreamResource(raw, sliceLength),
                totalLength,
                start,
                clampedEnd);
    }

    @Override
    public void deleteIfStoredLocally(String urlOrPath) {
        deleteStoredObject(urlOrPath);
    }

    @Override
    public boolean deleteStoredObject(String urlOrPath) {
        String[] parts = UploadValidator.parseStoredLocationUrl(urlOrPath);
        if (parts == null) {
            return true;
        }
        try {
            if (!Files.exists(rootLocation)) {
                return true;
            }
            Path realRoot = rootLocation.toRealPath();
            Path target = realRoot.resolve(parts[0]).resolve(parts[1]).normalize();
            if (target.startsWith(realRoot) && !Files.isSymbolicLink(target)) {
                Files.deleteIfExists(target);
            }
            return true;
        } catch (IOException | RuntimeException ex) {
            log.warn("Non-fatal local storage cleanup failure [folder={}, key={}, error={}]",
                    parts[0], parts[0] + "/" + parts[1], ex.getClass().getSimpleName());
            return false;
        }
    }
}
