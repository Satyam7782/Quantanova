package edu.mru.quantanova.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import edu.mru.quantanova.dto.UserSummaryDto;
import edu.mru.quantanova.dto.auth.AuthDtos.UpdateProfileRequest;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.mapper.UserMapper;
import edu.mru.quantanova.repository.UserRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

class UserServiceAvatarSecurityTest {

    private static final String AVATAR_A =
            "/api/v1/uploads/files/avatars/11111111-1111-4111-8111-111111111111.png";
    private static final String AVATAR_B =
            "/api/v1/uploads/files/avatars/22222222-2222-4222-8222-222222222222.webp";

    private UserRepository userRepository;
    private AuditService auditService;
    private StorageService storageService;
    private UserService userService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        auditService = mock(AuditService.class);
        storageService = mock(StorageService.class);
        userService = new UserService(userRepository, new UserMapper(), mock(PasswordEncoder.class), auditService);
        userService.setStorageService(storageService);
    }

    @AfterEach
    void clearTransactionSynchronizations() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
        TransactionSynchronizationManager.setActualTransactionActive(false);
    }

    private static User buildUser(Long id, String avatarUrl) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setFullName("Test User");
        user.setEmail("user-" + id + "@mru.edu.in");
        user.setStudentId("QN" + id);
        user.setDepartment("Quantum Computing");
        user.setAcademicYear("3rd Year");
        user.setPhone("9876543210");
        user.setPasswordHash("hashed");
        user.setRole(Role.STUDENT);
        user.setActive(true);
        user.setAvatarUrl(avatarUrl);
        return user;
    }

    @Test
    void updateProfileDeletesPreviousAvatarOnlyAfterTransactionCommit() {
        User user = buildUser(10L, AVATAR_A);
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(userRepository.existsByAvatarUrlAndIdNot(AVATAR_B, 10L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.existsByAvatarUrl(AVATAR_A)).thenReturn(false);
        when(storageService.deleteStoredObject(AVATAR_A)).thenReturn(true);

        TransactionSynchronizationManager.initSynchronization();
        TransactionSynchronizationManager.setActualTransactionActive(true);

        UserSummaryDto result = userService.updateProfile(
                10L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", AVATAR_B));

        assertEquals(AVATAR_B, result.avatarUrl());
        // Not deleted before transaction commits
        verify(storageService, never()).deleteStoredObject(any());

        List<TransactionSynchronization> syncs = TransactionSynchronizationManager.getSynchronizations();
        assertEquals(1, syncs.size());
        syncs.forEach(TransactionSynchronization::afterCommit);

        verify(storageService).deleteStoredObject(AVATAR_A);
    }

    @Test
    void rollbackDoesNotDeletePreviousAvatar() {
        User user = buildUser(11L, AVATAR_A);
        when(userRepository.findById(11L)).thenReturn(Optional.of(user));
        when(userRepository.existsByAvatarUrlAndIdNot(AVATAR_B, 11L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        TransactionSynchronizationManager.initSynchronization();
        TransactionSynchronizationManager.setActualTransactionActive(true);

        userService.updateProfile(
                11L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", AVATAR_B));

        List<TransactionSynchronization> syncs = TransactionSynchronizationManager.getSynchronizations();
        syncs.forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));

        verify(storageService, never()).deleteStoredObject(any());
        verify(storageService, never()).deleteIfStoredLocally(any());
    }

    @Test
    void storageFailureDoesNotCorruptOrFailProfileUpdate() {
        User user = buildUser(12L, AVATAR_A);
        when(userRepository.findById(12L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.existsByAvatarUrl(AVATAR_A)).thenReturn(false);
        when(storageService.deleteStoredObject(AVATAR_A)).thenReturn(false);

        UserSummaryDto removed = userService.updateProfile(
                12L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", ""));
        assertNull(removed.avatarUrl());
        verify(storageService).deleteStoredObject(AVATAR_A);

        User userWithRuntimeFailure = buildUser(13L, AVATAR_B);
        when(userRepository.findById(13L)).thenReturn(Optional.of(userWithRuntimeFailure));
        when(userRepository.existsByAvatarUrl(AVATAR_B)).thenReturn(false);
        when(storageService.deleteStoredObject(AVATAR_B)).thenThrow(new RuntimeException("S3 timeout"));

        UserSummaryDto clearedDespiteThrow = userService.updateProfile(
                13L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", ""));
        assertNull(clearedDespiteThrow.avatarUrl());
        verify(storageService).deleteStoredObject(AVATAR_B);
    }

    @Test
    void concurrentReactivationPreventsDeletingStillReferencedAvatar() {
        User user = buildUser(14L, AVATAR_A);
        when(userRepository.findById(14L)).thenReturn(Optional.of(user));
        when(userRepository.existsByAvatarUrlAndIdNot(AVATAR_B, 14L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        // Simulates another committed update reassigning AVATAR_A before afterCommit runs
        when(userRepository.existsByAvatarUrl(AVATAR_A)).thenReturn(true);

        userService.updateProfile(
                14L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", AVATAR_B));

        verify(storageService, never()).deleteStoredObject(any());
        verify(storageService, never()).deleteIfStoredLocally(any());
    }

    @Test
    void nonAvatarOrExternalOrDefaultPreviousUrlsAreNeverDeleted() {
        for (String legacyOrExternal : List.of(
                "https://cdn.example.org/shared-default.png",
                "/assets/default-avatar.png",
                "/api/v1/uploads/files/posters/33333333-3333-4333-8333-333333333333.png",
                "/api/v1/uploads/files/avatars/default.png")) {
            User user = buildUser(15L, legacyOrExternal);
            when(userRepository.findById(15L)).thenReturn(Optional.of(user));
            when(userRepository.existsByAvatarUrlAndIdNot(AVATAR_A, 15L)).thenReturn(false);
            when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

            UserSummaryDto updated = userService.updateProfile(
                    15L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", AVATAR_A));
            assertEquals(AVATAR_A, updated.avatarUrl());
        }

        verify(storageService, never()).deleteStoredObject(any());
        verify(storageService, never()).deleteIfStoredLocally(any());
    }

    @Test
    void invalidAndForeignAvatarAssignmentsAreRejectedBeforeSave() {
        User user = buildUser(16L, AVATAR_A);
        when(userRepository.findById(16L)).thenReturn(Optional.of(user));
        when(userRepository.existsByAvatarUrlAndIdNot(AVATAR_B, 16L)).thenReturn(true);

        assertThrows(BusinessRuleException.class, () -> userService.updateProfile(
                16L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", AVATAR_B)));

        for (String invalid : List.of(
                "https://external.example/a.png",
                "http://external.example/a.png",
                "//external.example/a.png",
                "javascript:alert(1)",
                "data:image/png;base64,abc",
                "/api/v1/uploads/files/avatars/../gallery/11111111-1111-4111-8111-111111111111.png")) {
            assertThrows(BusinessRuleException.class, () -> userService.updateProfile(
                    16L, new UpdateProfileRequest("Test User", "Quantum Computing", "3rd Year", "9876543210", invalid)));
        }

        verify(userRepository, never()).save(any());
        verify(storageService, never()).deleteStoredObject(any());
    }
}
