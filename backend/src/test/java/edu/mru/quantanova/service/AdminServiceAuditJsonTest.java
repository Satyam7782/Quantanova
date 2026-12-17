package edu.mru.quantanova.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.mru.quantanova.controller.UploadController;
import edu.mru.quantanova.dto.admin.AdminDtos.UpdateSettingRequest;
import edu.mru.quantanova.dto.admin.AdminDtos.UploadFileResponse;
import edu.mru.quantanova.entity.SystemSetting;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.AuditLogRepository;
import edu.mru.quantanova.repository.ContactMessageRepository;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.MemberRepository;
import edu.mru.quantanova.repository.MembershipApplicationRepository;
import edu.mru.quantanova.repository.ProjectRepository;
import edu.mru.quantanova.repository.SystemSettingRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.CustomUserDetails;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

class AdminServiceAuditJsonTest {

    @Test
    void updateSettingSerializesAuditDetailsAsValidJsonWhenValueHasSpecialCharactersOrNull() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        SystemSettingRepository settingRepository = mock(SystemSettingRepository.class);
        AuditService auditService = mock(AuditService.class);

        AdminService adminService = new AdminService(
                userRepository,
                mock(MemberRepository.class),
                mock(MembershipApplicationRepository.class),
                mock(EventRepository.class),
                mock(EventRegistrationRepository.class),
                mock(ContactMessageRepository.class),
                mock(ProjectRepository.class),
                settingRepository,
                mock(AuditLogRepository.class),
                new DomainMapper(),
                auditService
        );

        User actor = new User();
        ReflectionTestUtils.setField(actor, "id", 1L);
        SystemSetting existing = new SystemSetting();
        existing.setSettingKey("homepage_announcement_banner");
        existing.setSettingValue("old");

        String trickyValue = "Line 1 \"quoted\" \\ backslash\nLine 2";
        when(userRepository.findById(1L)).thenReturn(Optional.of(actor));
        when(settingRepository.findById("homepage_announcement_banner")).thenReturn(Optional.of(existing));
        when(settingRepository.save(any(SystemSetting.class))).thenAnswer(inv -> {
            SystemSetting s = inv.getArgument(0);
            if ("\"null-test\"".equals(s.getSettingValue())) {
                s.setSettingValue(null);
            }
            return s;
        });

        adminService.updateSetting(1L, "homepage_announcement_banner", new UpdateSettingRequest(trickyValue));
        adminService.updateSetting(1L, "homepage_announcement_banner", new UpdateSettingRequest("\"null-test\""));

        ArgumentCaptor<String> jsonCaptor = ArgumentCaptor.forClass(String.class);
        verify(auditService, org.mockito.Mockito.times(2)).record(
                eq(actor), eq("SYSTEM_SETTING_UPDATED"), eq("system_settings"),
                eq("homepage_announcement_banner"), jsonCaptor.capture());

        ObjectMapper mapper = new ObjectMapper();
        JsonNode specialParsed = mapper.readTree(jsonCaptor.getAllValues().get(0));
        assertEquals(trickyValue, specialParsed.get("value").asText());

        JsonNode nullParsed = mapper.readTree(jsonCaptor.getAllValues().get(1));
        assertTrue(nullParsed.has("value"));
        assertTrue(nullParsed.get("value").isNull());
    }

    @Test
    void uploadAuditDetailsHandleNullAndSpecialFolderStringsSafely() throws Exception {
        StorageService storageService = mock(StorageService.class);
        AuditService auditService = mock(AuditService.class);
        UserRepository userRepository = mock(UserRepository.class);
        UploadController controller = new UploadController(storageService, auditService, userRepository);

        User actor = new User();
        ReflectionTestUtils.setField(actor, "id", 7L);
        actor.setEmail("sa@mru.edu.in");
        actor.setPasswordHash("pw");
        actor.setRole(Role.SUPER_ADMIN);
        when(userRepository.findById(7L)).thenReturn(Optional.of(actor));
        when(storageService.store(eq("avatars"), any()))
                .thenReturn(new UploadFileResponse(null, "a.png", "/api/v1/uploads/files/avatars/a.png", "image/png", 123L))
                .thenReturn(new UploadFileResponse("avatars\"\\x\ny", "b.png", "/api/v1/uploads/files/avatars/b.png", "image/png", 456L));

        CustomUserDetails principal = new CustomUserDetails(actor);
        MockMultipartFile file = new MockMultipartFile("file", "a.png", "image/png", new byte[] {1, 2, 3});

        controller.upload(principal, "avatars", file);
        controller.upload(principal, "avatars", file);

        ArgumentCaptor<String> jsonCaptor = ArgumentCaptor.forClass(String.class);
        verify(auditService, org.mockito.Mockito.times(2)).record(
                eq(actor), eq("FILE_UPLOADED"), eq("storage"), any(), jsonCaptor.capture());

        ObjectMapper mapper = new ObjectMapper();
        JsonNode nullParsed = mapper.readTree(jsonCaptor.getAllValues().get(0));
        assertTrue(nullParsed.get("folder").isNull());
        assertEquals(123L, nullParsed.get("size").asLong());

        JsonNode specialParsed = mapper.readTree(jsonCaptor.getAllValues().get(1));
        assertEquals("avatars\"\\x\ny", specialParsed.get("folder").asText());
        assertEquals(456L, specialParsed.get("size").asLong());
    }
}
