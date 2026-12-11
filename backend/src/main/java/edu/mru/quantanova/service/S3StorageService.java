package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

/**
 * Persistent S3-compatible object storage backend targeting Cloudflare R2.
 * Activated via STORAGE_TYPE=s3 (app.storage.type=s3).
 */
@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "s3")
public class S3StorageService implements StorageService {

    private final S3Client s3Client;
    private final String bucket;
    private final UploadValidator validator;

    @Autowired
    public S3StorageService(
            @Value("${app.storage.r2.endpoint:}") String endpoint,
            @Value("${app.storage.r2.bucket:}") String bucket,
            @Value("${app.storage.r2.access-key-id:}") String accessKeyId,
            @Value("${app.storage.r2.secret-access-key:}") String secretAccessKey,
            @Value("${app.storage.r2.region:auto}") String region,
            @Value("${app.storage.max-image-size-mb:100}") long maxImageSizeMb,
            @Value("${app.storage.max-doc-size-mb:10}") long maxDocSizeMb,
            @Value("${app.storage.max-video-size-mb:500}") long maxVideoSizeMb) {
        if (endpoint.isBlank() || bucket.isBlank() || accessKeyId.isBlank() || secretAccessKey.isBlank()) {
            throw new IllegalStateException(
                    "R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY must be set when STORAGE_TYPE=s3");
        }
        this.bucket = bucket.trim();
        this.validator = new UploadValidator(maxImageSizeMb, maxDocSizeMb, maxVideoSizeMb);
        this.s3Client = S3Client.builder()
                .endpointOverride(URI.create(endpoint.trim()))
                .region(Region.of(region != null && !region.isBlank() ? region.trim() : "auto"))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(accessKeyId.trim(), secretAccessKey.trim())))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(true).build())
                .build();
    }

    S3StorageService(
            S3Client s3Client,
            String bucket,
            long maxImageSizeMb,
            long maxDocSizeMb,
            long maxVideoSizeMb) {
        this.s3Client = s3Client;
        this.bucket = bucket;
        this.validator = new UploadValidator(maxImageSizeMb, maxDocSizeMb, maxVideoSizeMb);
    }

    @Override
    public UploadFileResponse store(String folder, MultipartFile file) {
        String safeFolder = UploadValidator.validateFolder(folder);
        String detectedMime = validator.validateAndDetectMime(safeFolder, file);
        String extension = UploadValidator.extensionForMime(detectedMime);
        String storedName = UUID.randomUUID() + extension;
        String key = safeFolder + "/" + storedName;

        Path tempFile = null;
        try {
            tempFile = Files.createTempFile("qn-r2-upload-", extension);
            try (InputStream is = file.getInputStream()) {
                Files.copy(is, tempFile, StandardCopyOption.REPLACE_EXISTING);
            }
            PutObjectRequest putReq = PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .contentType(detectedMime)
                    .contentLength(Files.size(tempFile))
                    .build();
            s3Client.putObject(putReq, RequestBody.fromFile(tempFile));

            return new UploadFileResponse(
                    safeFolder,
                    storedName,
                    UploadValidator.FILES_URL_PREFIX + key,
                    detectedMime,
                    file.getSize());
        } catch (IOException | S3Exception ex) {
            throw new BusinessRuleException("STORAGE_WRITE_FAILED", "Failed to store uploaded file in object storage");
        } finally {
            if (tempFile != null) {
                try {
                    Files.deleteIfExists(tempFile);
                } catch (IOException ignored) {}
            }
        }
    }

    @Override
    public Resource loadAsResource(String folder, String filename) {
        String key = validatedKey(folder, filename);
        try {
            ResponseInputStream<GetObjectResponse> stream = s3Client.getObject(
                    GetObjectRequest.builder().bucket(bucket).key(key).build());
            long length = stream.response().contentLength() != null ? stream.response().contentLength() : -1L;
            return new InputStreamResource(stream) {
                @Override
                public long contentLength() {
                    return length;
                }
            };
        } catch (NoSuchKeyException ex) {
            throw new ResourceNotFoundException("File not found");
        } catch (S3Exception ex) {
            if (ex.statusCode() == 404) {
                throw new ResourceNotFoundException("File not found");
            }
            throw new BusinessRuleException("STORAGE_READ_FAILED", "Unable to retrieve media from object storage");
        }
    }

    @Override
    public long contentLength(String folder, String filename) {
        String key = validatedKey(folder, filename);
        try {
            HeadObjectResponse head = s3Client.headObject(
                    HeadObjectRequest.builder().bucket(bucket).key(key).build());
            return head.contentLength() != null ? head.contentLength() : 0L;
        } catch (NoSuchKeyException ex) {
            throw new ResourceNotFoundException("File not found");
        } catch (S3Exception ex) {
            if (ex.statusCode() == 404) {
                throw new ResourceNotFoundException("File not found");
            }
            throw new BusinessRuleException("STORAGE_READ_FAILED", "Unable to query media metadata from object storage");
        }
    }

    @Override
    public StorageRangeSlice loadRange(String folder, String filename, long start, long end) {
        String key = validatedKey(folder, filename);
        try {
            HeadObjectResponse head = s3Client.headObject(
                    HeadObjectRequest.builder().bucket(bucket).key(key).build());
            long totalLength = head.contentLength() != null ? head.contentLength() : 0L;
            long clampedEnd = Math.min(end, Math.max(0L, totalLength - 1));
            long sliceLength = Math.max(0L, clampedEnd - start + 1);
            ResponseInputStream<GetObjectResponse> stream = s3Client.getObject(
                    GetObjectRequest.builder()
                            .bucket(bucket)
                            .key(key)
                            .range("bytes=" + start + "-" + clampedEnd)
                            .build());
            Resource slice = new InputStreamResource(stream) {
                @Override
                public long contentLength() {
                    return sliceLength;
                }
            };
            return new StorageRangeSlice(slice, totalLength, start, clampedEnd);
        } catch (NoSuchKeyException ex) {
            throw new ResourceNotFoundException("File not found");
        } catch (S3Exception ex) {
            if (ex.statusCode() == 404) {
                throw new ResourceNotFoundException("File not found");
            }
            throw new BusinessRuleException("STORAGE_READ_FAILED", "Unable to stream media range from object storage");
        }
    }

    @Override
    public void deleteIfStoredLocally(String urlOrPath) {
        String[] parts = UploadValidator.parseStoredLocationUrl(urlOrPath);
        if (parts == null) {
            return;
        }
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucket)
                    .key(parts[0] + "/" + parts[1])
                    .build());
        } catch (S3Exception ignored) {
            // Non-fatal cleanup best-effort
        }
    }

    private static String validatedKey(String folder, String filename) {
        String safeFolder = UploadValidator.validateFolder(folder);
        if (filename == null || !UploadValidator.SAFE_STORED_FILENAME.matcher(filename).matches()) {
            throw new ResourceNotFoundException("File not found");
        }
        return safeFolder + "/" + filename;
    }
}
