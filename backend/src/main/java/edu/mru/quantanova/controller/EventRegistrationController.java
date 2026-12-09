package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.event.EventDtos.EventRegistrationDto;
import edu.mru.quantanova.dto.event.EventDtos.UpdateAttendanceRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/event-registrations")
@Tag(name = "Event Registrations", description = "Individual registration, cancellation, participant lists, and attendance")
public class EventRegistrationController {

    private final EventService eventService;

    public EventRegistrationController(EventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping("/individual/{eventId}")
    @Operation(summary = "Register individually for an event")
    public ResponseEntity<ApiResponse<EventRegistrationDto>> registerIndividual(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long eventId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Registered for event",
                eventService.registerIndividual(principal.getUserId(), eventId)));
    }

    @GetMapping("/me")
    @Operation(summary = "List authenticated user's event registrations")
    public ResponseEntity<ApiResponse<List<EventRegistrationDto>>> myRegistrations(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Registrations loaded",
                eventService.getMyRegistrations(principal.getUserId())));
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancel an event registration within policy")
    public ResponseEntity<ApiResponse<EventRegistrationDto>> cancel(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        boolean isAdmin = RolePermissions.hasPermission(principal.getRole(), Permission.EVENTS_MANAGE);
        return ResponseEntity.ok(ApiResponse.ok(
                "Registration cancelled",
                eventService.cancelRegistration(principal.getUserId(), isAdmin, id)));
    }

    @GetMapping("/event/{eventId}")
    @PreAuthorize("@perm.has(authentication, 'EVENTS_MANAGE') or @perm.has(authentication, 'ATTENDANCE_EXPORT')")
    @Operation(summary = "List participants for an event (Admin)")
    public ResponseEntity<ApiResponse<List<EventRegistrationDto>>> participants(@PathVariable Long eventId) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Participants loaded",
                eventService.getEventParticipants(eventId)));
    }

    @PatchMapping("/{id}/attendance")
    @PreAuthorize("@perm.has(authentication, 'ATTENDANCE_EXPORT')")
    @Operation(summary = "Mark participant attendance (Admin)")
    public ResponseEntity<ApiResponse<EventRegistrationDto>> markAttendance(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateAttendanceRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Attendance updated",
                eventService.updateAttendance(principal.getUserId(), id, request)));
    }
}
