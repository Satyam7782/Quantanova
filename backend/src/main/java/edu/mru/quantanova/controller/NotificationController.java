package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.NotificationDtos.MarkAllReadResponse;
import edu.mru.quantanova.dto.NotificationDtos.NotificationDto;
import edu.mru.quantanova.dto.NotificationDtos.UnreadCountResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
@Tag(name = "Notifications", description = "Authenticated user notification center")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    @Operation(summary = "List authenticated user's notifications")
    public ResponseEntity<ApiResponse<PagedResponse<NotificationDto>>> list(
            @AuthenticationPrincipal CustomUserDetails principal,
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Notifications loaded",
                notificationService.listNotifications(principal.getUserId(), unreadOnly, pageable)));
    }

    @GetMapping("/unread-count")
    @Operation(summary = "Get unread notification count for the authenticated user")
    public ResponseEntity<ApiResponse<UnreadCountResponse>> unreadCount(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Unread notification count loaded",
                notificationService.getUnreadCount(principal.getUserId())));
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Mark one notification owned by the authenticated user as read")
    public ResponseEntity<ApiResponse<NotificationDto>> markAsRead(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Notification marked as read",
                notificationService.markAsRead(principal.getUserId(), id)));
    }

    @PostMapping("/read-all")
    @Operation(summary = "Mark all unread notifications for the authenticated user as read")
    public ResponseEntity<ApiResponse<MarkAllReadResponse>> markAllAsRead(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                "All notifications marked as read",
                notificationService.markAllAsRead(principal.getUserId())));
    }
}
