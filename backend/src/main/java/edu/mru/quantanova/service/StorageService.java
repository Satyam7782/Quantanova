package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

/**
 * Storage abstraction decoupling upload persistence from controllers and domain services.
 * Zero-budget default implementation uses LocalDiskStorageService.
 */
public interface StorageService {

    UploadFileResponse store(String folder, MultipartFile file);

    Resource loadAsResource(String folder, String filename);

    void deleteIfStoredLocally(String urlOrPath);
}
