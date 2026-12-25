package edu.mru.quantanova.service;

import edu.mru.quantanova.controller.UploadController;
import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.StorageService.StorageRangeSlice;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.AbortableInputStream;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;
import software.amazon.awssdk.services.s3.model.S3Exception;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class S3StorageServiceTest {

    @Mock
    private S3Client s3Client;

    private final ApplicationContextRunner storageContextRunner = new ApplicationContextRunner()
            .withUserConfiguration(LocalDiskStorageService.class, S3StorageService.class);

    private S3StorageService createService() {
        return new S3StorageService(s3Client, "quantanova-media", 100L, 10L, 500L);
    }

    private static byte[] validPngBytes() throws Exception {
        BufferedImage img = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "png", baos);
        return baos.toByteArray();
    }

    @Test
    void localStorageModeRegistersLocalDiskStorageOnly(@TempDir Path tempDir) {
        storageContextRunner
                .withPropertyValues(
                        "app.storage.type=local",
                        "app.storage.upload-dir=" + tempDir.toAbsolutePath(),
                        "app.storage.min-free-space-mb=0")
                .run(context -> {
                    assertTrue(context.getStartupFailure() == null);
                    assertTrue(context.containsBean("localDiskStorageService"));
                    assertFalse(context.containsBean("s3StorageService"));
                });
    }

    @Test
    void s3StorageModeRegistersS3StorageWithProviderNeutralProperties() {
        storageContextRunner
                .withPropertyValues(
                        "app.storage.type=s3",
                        "app.storage.s3.endpoint=https://s3.us-east-005.backblazeb2.com",
                        "app.storage.s3.region=us-east-005",
                        "app.storage.s3.bucket=quantanova-media",
                        "app.storage.s3.access-key=test-key-id",
                        "app.storage.s3.secret-key=test-secret-key",
                        "app.storage.s3.path-style-access=true")
                .run(context -> {
                    assertTrue(context.getStartupFailure() == null);
                    assertTrue(context.containsBean("s3StorageService"));
                    assertFalse(context.containsBean("localDiskStorageService"));
                    assertThrows(ClassNotFoundException.class, () -> Class.forName(
                            "software.amazon.awssdk.http.nio.netty.NettyNioAsyncHttpClient"));
                    assertThrows(ClassNotFoundException.class, () -> Class.forName(
                            "software.amazon.awssdk.http.apache.ApacheHttpClient"));
                });
    }

    @Test
    void s3StorageModeFailsStartupWhenRequiredCredentialsOrEndpointAreInvalid() {
        storageContextRunner
                .withPropertyValues(
                        "app.storage.type=s3",
                        "app.storage.s3.endpoint=",
                        "app.storage.s3.bucket=quantanova-media",
                        "app.storage.s3.access-key=test-key-id",
                        "app.storage.s3.secret-key=test-secret-key")
                .run(context -> assertTrue(context.getStartupFailure() != null));

        assertThrows(IllegalStateException.class, () -> new S3StorageService(
                "s3.us-east-005.backblazeb2.com",
                "quantanova-media",
                "key-id",
                "secret-key",
                "us-east-005",
                true,
                100L,
                10L,
                500L));
    }

    @Test
    void storeUploadsValidatedMediaToPrivateBucketAndReturnsApiFileUrl() throws Exception {
        S3StorageService service = createService();
        byte[] png = validPngBytes();
        MockMultipartFile file = new MockMultipartFile("file", "quantum.png", "image/png", png);

        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenReturn(PutObjectResponse.builder().build());

        UploadFileResponse response = service.store("gallery", file);

        ArgumentCaptor<PutObjectRequest> putCaptor = ArgumentCaptor.forClass(PutObjectRequest.class);
        verify(s3Client).putObject(putCaptor.capture(), any(RequestBody.class));
        PutObjectRequest captured = putCaptor.getValue();

        assertEquals("quantanova-media", captured.bucket());
        assertEquals("image/png", captured.contentType());
        assertEquals(png.length, captured.contentLength());
        assertTrue(captured.key().startsWith("gallery/"));
        assertTrue(captured.key().endsWith(".png"));

        assertEquals("gallery", response.folder());
        assertEquals("image/png", response.contentType());
        assertEquals(png.length, response.sizeBytes());
        assertEquals("/api/v1/uploads/files/" + captured.key(), response.url());
    }

    @Test
    void storeRejectsDisallowedOrPolyglotPayloadBeforeCallingS3() {
        S3StorageService service = createService();
        MockMultipartFile malicious = new MockMultipartFile(
                "file",
                "bad.png",
                "image/png",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));

        assertThrows(BusinessRuleException.class, () -> service.store("gallery", malicious));
        verify(s3Client, never()).putObject(any(PutObjectRequest.class), any(RequestBody.class));
    }

    @Test
    void loadRangeClampsByteEndAndStreamsPartialRangeFromS3() throws Exception {
        S3StorageService service = createService();
        String filename = "11111111-1111-1111-1111-111111111111.mp4";
        byte[] sliceBytes = new byte[] { 4, 5, 6, 7 };

        when(s3Client.headObject(any(HeadObjectRequest.class)))
                .thenReturn(HeadObjectResponse.builder().contentLength(10L).build());
        when(s3Client.getObject(any(GetObjectRequest.class)))
                .thenReturn(new ResponseInputStream<>(
                        GetObjectResponse.builder().contentLength((long) sliceBytes.length).build(),
                        AbortableInputStream.create(new ByteArrayInputStream(sliceBytes))));

        StorageRangeSlice slice = service.loadRange("gallery", filename, 4L, 99L);

        ArgumentCaptor<GetObjectRequest> getCaptor = ArgumentCaptor.forClass(GetObjectRequest.class);
        verify(s3Client).getObject(getCaptor.capture());
        assertEquals("bytes=4-9", getCaptor.getValue().range());
        assertEquals("gallery/" + filename, getCaptor.getValue().key());

        assertEquals(10L, slice.totalLength());
        assertEquals(4L, slice.rangeStart());
        assertEquals(9L, slice.rangeEnd());
        assertArrayEquals(sliceBytes, slice.resource().getInputStream().readAllBytes());
    }

    @Test
    void loadRangeMapsMissingObjectToNotFound() {
        S3StorageService service = createService();
        String filename = "22222222-2222-2222-2222-222222222222.mp4";

        when(s3Client.headObject(any(HeadObjectRequest.class)))
                .thenThrow(NoSuchKeyException.builder().message("Missing").build());

        assertThrows(ResourceNotFoundException.class, () -> service.loadRange("gallery", filename, 0L, 1023L));
    }

    @Test
    void deleteIfStoredLocallyDeletesOnlyManagedApiFileUrls() {
        S3StorageService service = createService();
        String filename = "33333333-3333-3333-3333-333333333333.webp";

        service.deleteIfStoredLocally("https://external.example.com/image.webp");
        verify(s3Client, never()).deleteObject(any(DeleteObjectRequest.class));

        service.deleteIfStoredLocally("/api/v1/uploads/files/gallery/" + filename);
        ArgumentCaptor<DeleteObjectRequest> deleteCaptor = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3Client).deleteObject(deleteCaptor.capture());
        assertEquals("quantanova-media", deleteCaptor.getValue().bucket());
        assertEquals("gallery/" + filename, deleteCaptor.getValue().key());
    }

    @Test
    void uploadControllerRejectsBinaryUploadsWhenDisabledForEphemeralProdStorage() throws Exception {
        StorageService storage = Mockito.mock(StorageService.class);
        AuditService audit = Mockito.mock(AuditService.class);
        UserRepository users = Mockito.mock(UserRepository.class);
        UploadController controller = new UploadController(storage, audit, users);
        ReflectionTestUtils.setField(controller, "uploadsEnabled", false);

        CustomUserDetails principal = Mockito.mock(CustomUserDetails.class);
        when(principal.getRole()).thenReturn(Role.SUPER_ADMIN);
        MockMultipartFile file = new MockMultipartFile("file", "photo.png", "image/png", validPngBytes());

        BusinessRuleException ex = assertThrows(
                BusinessRuleException.class,
                () -> controller.upload(principal, "gallery", file));
        assertEquals("UPLOADS_DISABLED_EPHEMERAL_STORAGE", ex.getCode());
        verify(storage, never()).store(any(), any());
    }

    @Test
    void handlesS3FailuresCleanlyWithoutCrashingNonFatalDeletes() throws Exception {
        S3StorageService service = createService();
        MockMultipartFile file = new MockMultipartFile("file", "photo.png", "image/png", validPngBytes());

        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenThrow(S3Exception.builder().statusCode(403).message("Denied").build());

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> service.store("gallery", file));
        assertEquals("STORAGE_WRITE_FAILED", ex.getCode());

        Mockito.doThrow(S3Exception.builder().statusCode(500).message("Transient").build())
                .when(s3Client).deleteObject(any(DeleteObjectRequest.class));
        assertEquals(false, service.deleteStoredObject("/api/v1/uploads/files/gallery/33333333-3333-3333-3333-333333333333.webp"));
        Mockito.doThrow(new RuntimeException("Network timeout"))
                .when(s3Client).deleteObject(any(DeleteObjectRequest.class));
        assertEquals(false, service.deleteStoredObject("/api/v1/uploads/files/avatars/33333333-3333-3333-3333-333333333333.webp"));
        Mockito.verify(s3Client, Mockito.times(2)).deleteObject(any(DeleteObjectRequest.class));
    }

    @Test
    void uploadControllerRangeRequestTriggersSingleHeadObjectAndImmutableCacheHeaders() throws Exception {
        S3StorageService service = createService();
        UploadController controller = new UploadController(service, Mockito.mock(AuditService.class), Mockito.mock(UserRepository.class));
        String filename = "44444444-4444-4444-4444-444444444444.mp4";
        byte[] chunkBytes = "video-slice".getBytes(StandardCharsets.UTF_8);

        when(s3Client.headObject(any(HeadObjectRequest.class)))
                .thenReturn(HeadObjectResponse.builder().contentLength(5_000_000L).build());
        when(s3Client.getObject(any(GetObjectRequest.class)))
                .thenReturn(new ResponseInputStream<>(
                        GetObjectResponse.builder().contentLength((long) chunkBytes.length).build(),
                        AbortableInputStream.create(new ByteArrayInputStream(chunkBytes))));

        var response = controller.serveFile(null, "gallery", filename, "bytes=0-10");
        assertEquals(206, response.getStatusCode().value());
        String cacheControl = response.getHeaders().getCacheControl();
        assertTrue(cacheControl != null && cacheControl.contains("max-age=31536000") && cacheControl.contains("immutable"));
        verify(s3Client, Mockito.times(1)).headObject(any(HeadObjectRequest.class));
        verify(s3Client, Mockito.times(1)).getObject(any(GetObjectRequest.class));
    }

    @Test
    void uploadControllerHeadRequestUsesHeadObjectOnlyWithoutOpeningGetObjectStream() throws Exception {
        S3StorageService service = createService();
        UploadController controller = new UploadController(service, Mockito.mock(AuditService.class), Mockito.mock(UserRepository.class));
        String filename = "55555555-5555-5555-5555-555555555555.mp4";

        when(s3Client.headObject(any(HeadObjectRequest.class)))
                .thenReturn(HeadObjectResponse.builder().contentLength(2_048_000L).build());

        var response = controller.serveFile(null, "gallery", filename, null, HttpMethod.HEAD);
        assertEquals(200, response.getStatusCode().value());
        assertEquals(2_048_000L, response.getHeaders().getContentLength());
        String cacheControl = response.getHeaders().getCacheControl();
        assertTrue(cacheControl != null && cacheControl.contains("max-age=31536000") && cacheControl.contains("immutable"));
        verify(s3Client, Mockito.times(1)).headObject(any(HeadObjectRequest.class));
        verify(s3Client, never()).getObject(any(GetObjectRequest.class));
    }

    @Test
    void uploadControllerConditionalEtagReturns304WithoutOpeningGetObjectStream() throws Exception {
        S3StorageService service = createService();
        UploadController controller = new UploadController(service, Mockito.mock(AuditService.class), Mockito.mock(UserRepository.class));
        String filename = "66666666-6666-6666-6666-666666666666.png";

        when(s3Client.headObject(any(HeadObjectRequest.class)))
                .thenReturn(HeadObjectResponse.builder().contentLength(8_122_375L).build());

        var response = controller.serveFile(null, "gallery", filename, null, "\"" + filename + "\"", HttpMethod.GET);
        assertEquals(304, response.getStatusCode().value());
        assertEquals(null, response.getBody());
        assertEquals("\"" + filename + "\"", response.getHeaders().getETag());
        verify(s3Client, Mockito.times(1)).headObject(any(HeadObjectRequest.class));
        verify(s3Client, never()).getObject(any(GetObjectRequest.class));
    }
}
