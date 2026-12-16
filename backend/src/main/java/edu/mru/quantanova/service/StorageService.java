package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import java.io.IOException;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

/**
 * Storage abstraction decoupling upload persistence from controllers and domain services.
 * Supports local disk storage (dev) and S3-compatible private object storage such as Backblaze B2 (prod).
 */
public interface StorageService {

    record StorageRangeSlice(Resource resource, long totalLength, long rangeStart, long rangeEnd) {}

    UploadFileResponse store(String folder, MultipartFile file);

    Resource loadAsResource(String folder, String filename);

    long contentLength(String folder, String filename) throws IOException;

    StorageRangeSlice loadRange(String folder, String filename, long start, long end) throws IOException;

    default StorageRangeSlice loadRange(String folder, String filename, long totalLength, long start, long end)
            throws IOException {
        return loadRange(folder, filename, start, end);
    }

    void deleteIfStoredLocally(String urlOrPath);

    default boolean deleteStoredObject(String urlOrPath) {
        deleteIfStoredLocally(urlOrPath);
        return true;
    }
}
