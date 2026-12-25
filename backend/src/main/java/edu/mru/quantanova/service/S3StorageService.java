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
import java.time.Duration;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import software.amazon.awssdk.core.client.config.ClientOverrideConfiguration;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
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
 * Persistent S3-compatible object storage backend targeting private buckets
 * such as Backblaze B2. Activated via STORAGE_TYPE=s3 (app.storage.type=s3).
 */
@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "s3")
public class S3StorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(S3StorageService.class);

    private final S3Client s3Client;
    private final String bucket;
    private final UploadValidator validator;

    @Autowired
    public S3StorageService(
            @Value("${app.storage.s3.endpoint:}") String endpoint,
            @Value("${app.storage.s3.bucket:}") String bucket,
            @Value("${app.storage.s3.access-key:}") String accessKey,
            @Value("${app.storage.s3.secret-key:}") String secretKey,
            @Value("${app.storage.s3.region:us-east-1}") String region,
            @Value("${app.storage.s3.path-style-access:true}") boolean pathStyleAccess,
            @Value("${app.storage.max-image-size-mb:100}") long maxImageSizeMb,
            @Value("${app.storage.max-doc-size-mb:10}") long maxDocSizeMb,
            @Value("${app.storage.max-video-size-mb:500}") long maxVideoSizeMb) {
        if (endpoint.isBlank() || bucket.isBlank() || accessKey.isBlank() || secretKey.isBlank()) {
            throw new IllegalStateException(
                    "S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY must be set when STORAGE_TYPE=s3");
        }
        String normalizedEndpoint = endpoint.trim();
        if (!normalizedEndpoint.startsWith("https://") && !normalizedEndpoint.startsWith("http://")) {
            throw new IllegalStateException("S3_ENDPOINT must be a valid HTTP/HTTPS URL");
        }
        this.bucket = bucket.trim();
        this.validator = new UploadValidator(maxImageSizeMb, maxDocSizeMb, maxVideoSizeMb);
        this.s3Client = S3Client.builder()
                .httpClientBuilder(UrlConnectionHttpClient.builder()
                        .connectionTimeout(Duration.ofSeconds(10))
                        .socketTimeout(Duration.ofSeconds(30)))
                .endpointOverride(URI.create(normalizedEndpoint))
                .region(Region.of(region != null && !region.isBlank() ? region.trim() : "us-east-1"))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(accessKey.trim(), secretKey.trim())))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(pathStyleAccess).build())
                .overrideConfiguration(ClientOverrideConfiguration.builder()
                        .apiCallAttemptTimeout(Duration.ofSeconds(15))
                        .apiCallTimeout(Duration.ofSeconds(45))
                        .build())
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
            tempFile = Files.createTempFile("qn-s3-upload-", extension);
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
        } catch (S3Exception ex) {
            logS3Failure("putObject", key, ex, false);
            throw new BusinessRuleException("STORAGE_WRITE_FAILED", "Failed to store uploaded file in object storage");
        } catch (IOException ex) {
            log.error("S3 upload I/O failure [operation=putObject, bucket={}, key={}, reason={}]",
                    bucket, key, ex.getClass().getSimpleName());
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
            logS3Failure("getObject", key, ex, false);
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
            logS3Failure("headObject", key, ex, false);
            throw new BusinessRuleException("STORAGE_READ_FAILED", "Unable to query media metadata from object storage");
        }
    }

    @Override
    public StorageRangeSlice loadRange(String folder, String filename, long start, long end) {
        long totalLength = contentLength(folder, filename);
        return loadRange(folder, filename, totalLength, start, end);
    }

    @Override
    public StorageRangeSlice loadRange(String folder, String filename, long totalLength, long start, long end) {
        String key = validatedKey(folder, filename);
        try {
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
            logS3Failure("getObjectRange", key, ex, false);
            throw new BusinessRuleException("STORAGE_READ_FAILED", "Unable to stream media range from object storage");
        }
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
        String key = parts[0] + "/" + parts[1];
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .build());
            return true;
        } catch (S3Exception ex) {
            // Non-fatal cleanup best-effort
            logS3Failure("deleteObject", key, ex, true);
            return false;
        } catch (RuntimeException ex) {
            log.warn("Non-fatal S3 storage failure [operation=deleteObject, bucket={}, key={}, error={}]",
                    bucket, key, ex.getClass().getSimpleName());
            return false;
        }
    }

    private void logS3Failure(String operation, String key, S3Exception ex, boolean warnOnly) {
        String awsCode = ex.awsErrorDetails() != null && ex.awsErrorDetails().errorCode() != null
                ? ex.awsErrorDetails().errorCode()
                : "unknown";
        if (warnOnly) {
            log.warn("Non-fatal S3 storage failure [operation={}, bucket={}, key={}, statusCode={}, awsErrorCode={}]",
                    operation, bucket, key, ex.statusCode(), awsCode);
        } else {
            log.error("S3 storage failure [operation={}, bucket={}, key={}, statusCode={}, awsErrorCode={}]",
                    operation, bucket, key, ex.statusCode(), awsCode);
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
