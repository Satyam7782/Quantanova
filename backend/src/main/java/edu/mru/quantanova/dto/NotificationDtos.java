package edu.mru.quantanova.dto;

import edu.mru.quantanova.entity.enums.NotificationCategory;
import java.time.Instant;

public final class NotificationDtos {

    private NotificationDtos() {}

    public record NotificationDto(
            Long id,
            NotificationCategory category,
            String title,
            String message,
            String linkPath,
            String referenceType,
            Long referenceId,
            boolean read,
            Instant readAt,
            Instant createdAt
    ) {}

    public record UnreadCountResponse(long unreadCount) {}

    public record MarkAllReadResponse(int markedCount) {}
}
