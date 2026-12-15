package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.NotificationDtos.MarkAllReadResponse;
import edu.mru.quantanova.dto.NotificationDtos.NotificationDto;
import edu.mru.quantanova.dto.NotificationDtos.UnreadCountResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.entity.Notification;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.repository.NotificationRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import java.time.Instant;
import java.util.Collection;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Persistent Notification Center service enforcing strict per-recipient ownership.
 */
@Service
public class NotificationService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final int MAX_TITLE_LEN = 180;
    private static final int MAX_MESSAGE_LEN = 1000;
    private static final int MAX_LINK_LEN = 255;

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationDto> listNotifications(Long userId, boolean unreadOnly, Pageable pageable) {
        int pageNum = pageable != null ? Math.max(0, pageable.getPageNumber()) : 0;
        int pageSize = pageable != null ? Math.min(MAX_PAGE_SIZE, Math.max(1, pageable.getPageSize())) : 20;
        Pageable bounded = PageRequest.of(pageNum, pageSize);

        Page<Notification> page = unreadOnly
                ? notificationRepository.findByRecipientIdAndReadFalseOrderByCreatedAtDescIdDesc(userId, bounded)
                : notificationRepository.findByRecipientIdOrderByCreatedAtDescIdDesc(userId, bounded);
        return PagedResponse.from(page.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse getUnreadCount(Long userId) {
        return new UnreadCountResponse(notificationRepository.countByRecipientIdAndReadFalse(userId));
    }

    @Transactional
    public NotificationDto markAsRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        Long ownerId = notification.getRecipient() != null ? notification.getRecipient().getId() : null;
        if (!Objects.equals(ownerId, userId)) {
            throw new AccessDeniedException("You do not have permission to access this notification");
        }
        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(Instant.now());
            notification = notificationRepository.save(notification);
        }
        return toDto(notification);
    }

    @Transactional
    public MarkAllReadResponse markAllAsRead(Long userId) {
        int marked = notificationRepository.markAllReadByRecipientId(userId, Instant.now());
        return new MarkAllReadResponse(marked);
    }

    @Transactional
    public void notifyUser(
            User recipient,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        if (recipient == null || recipient.getId() == null || !recipient.isActive()) {
            return;
        }
        notificationRepository.save(buildNotification(recipient, category, title, message, linkPath, referenceType, referenceId));
    }

    @Transactional
    public void notifyUserById(
            Long recipientUserId,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        if (recipientUserId == null) {
            return;
        }
        userRepository.findById(recipientUserId).ifPresent(user ->
                notifyUser(user, category, title, message, linkPath, referenceType, referenceId));
    }

    @Transactional
    public void notifyRoles(
            Collection<Role> roles,
            Long excludeUserId,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        if (roles == null || roles.isEmpty()) {
            return;
        }
        List<User> recipients = userRepository.findByActiveTrueAndRoleIn(roles);
        saveForRecipients(recipients, excludeUserId, category, title, message, linkPath, referenceType, referenceId);
    }

    @Transactional
    public void notifyRolePermission(
            Permission requiredPermission,
            Long excludeUserId,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        if (requiredPermission == null) {
            return;
        }
        EnumSet<Role> targetRoles = EnumSet.noneOf(Role.class);
        for (Role role : Role.values()) {
            if (RolePermissions.hasPermission(role, requiredPermission)) {
                targetRoles.add(role);
            }
        }
        notifyRoles(targetRoles, excludeUserId, category, title, message, linkPath, referenceType, referenceId);
    }

    @Transactional
    public void notifyAllActiveUsers(
            Long excludeUserId,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        List<User> recipients = userRepository.findByActiveTrue();
        saveForRecipients(recipients, excludeUserId, category, title, message, linkPath, referenceType, referenceId);
    }

    private void saveForRecipients(
            List<User> recipients,
            Long excludeUserId,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        if (recipients == null || recipients.isEmpty()) {
            return;
        }
        Map<Long, User> deduplicated = new LinkedHashMap<>();
        for (User recipient : recipients) {
            if (recipient == null || recipient.getId() == null || !recipient.isActive()) {
                continue;
            }
            if (excludeUserId != null && Objects.equals(recipient.getId(), excludeUserId)) {
                continue;
            }
            deduplicated.putIfAbsent(recipient.getId(), recipient);
        }
        if (deduplicated.isEmpty()) {
            return;
        }
        List<Notification> batch = deduplicated.values().stream()
                .map(user -> buildNotification(user, category, title, message, linkPath, referenceType, referenceId))
                .toList();
        notificationRepository.saveAll(batch);
    }

    private Notification buildNotification(
            User recipient,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setCategory(category != null ? category : NotificationCategory.ADMINISTRATIVE);
        notification.setTitle(truncate(title, MAX_TITLE_LEN, "QuantaNova Notification"));
        notification.setMessage(truncate(message, MAX_MESSAGE_LEN, "You have a new platform update."));
        notification.setLinkPath(sanitizeInternalPath(linkPath));
        notification.setReferenceType(referenceType != null ? truncate(referenceType, 60, null) : null);
        notification.setReferenceId(referenceId);
        notification.setRead(false);
        return notification;
    }

    private static String sanitizeInternalPath(String linkPath) {
        if (linkPath == null) {
            return null;
        }
        String trimmed = linkPath.trim();
        if (trimmed.isEmpty() || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
            return null;
        }
        return trimmed.length() <= MAX_LINK_LEN ? trimmed : trimmed.substring(0, MAX_LINK_LEN);
    }

    private static String truncate(String value, int maxLength, String fallback) {
        String clean = value != null ? value.trim() : "";
        if (clean.isEmpty()) {
            return fallback;
        }
        return clean.length() <= maxLength ? clean : clean.substring(0, maxLength);
    }

    private NotificationDto toDto(Notification notification) {
        return new NotificationDto(
                notification.getId(),
                notification.getCategory(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getLinkPath(),
                notification.getReferenceType(),
                notification.getReferenceId(),
                notification.isRead(),
                notification.getReadAt(),
                notification.getCreatedAt()
        );
    }
}
