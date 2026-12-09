package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.event.EventDtos.EventDto;
import edu.mru.quantanova.dto.event.EventDtos.EventRequest;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.service.AdminService;
import edu.mru.quantanova.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/events")
@Tag(name = "Events", description = "Event listings, creation, updates, cancellation, and CSV export")
public class EventController {

    private final EventService eventService;
    private final AdminService adminService;

    public EventController(EventService eventService, AdminService adminService) {
        this.eventService = eventService;
        this.adminService = adminService;
    }

    @GetMapping
    @Operation(summary = "List public club events with search & filters (paginated)")
    public ResponseEntity<ApiResponse<PagedResponse<EventDto>>> list(
            @RequestParam(required = false) EventStatus status,
            @RequestParam(required = false) RegistrationStatus registrationStatus,
            @RequestParam(required = false) Boolean teamOnly,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "eventDatetime") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Events loaded", eventService.listEvents(false, status, registrationStatus, teamOnly, q, pageable)));
    }

    @GetMapping("/admin")
    @PreAuthorize("@perm.has(authentication, 'EVENTS_MANAGE') or @perm.has(authentication, 'ATTENDANCE_EXPORT')")
    @Operation(summary = "List all events including drafts for administration")
    public ResponseEntity<ApiResponse<PagedResponse<EventDto>>> listAllForAdmin(
            @RequestParam(required = false) EventStatus status,
            @RequestParam(required = false) RegistrationStatus registrationStatus,
            @RequestParam(required = false) Boolean teamOnly,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "eventDatetime") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Admin events loaded", eventService.listEvents(true, status, registrationStatus, teamOnly, q, pageable)));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get event details by slug (excludes DRAFT events for public callers)")
    public ResponseEntity<ApiResponse<EventDto>> getBySlug(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable String slug) {
        boolean includeDrafts = principal != null
                && (RolePermissions.hasPermission(principal.getRole(), Permission.EVENTS_MANAGE)
                || RolePermissions.hasPermission(principal.getRole(), Permission.ATTENDANCE_EXPORT));
        return ResponseEntity.ok(ApiResponse.ok("Event loaded", eventService.getEventBySlug(slug, includeDrafts)));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'EVENTS_MANAGE')")
    @Operation(summary = "Create an event (Admin)")
    public ResponseEntity<ApiResponse<EventDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody EventRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Event created", eventService.createEvent(principal.getUserId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'EVENTS_MANAGE')")
    @Operation(summary = "Update an event (Admin)")
    public ResponseEntity<ApiResponse<EventDto>> update(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody EventRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Event updated", eventService.updateEvent(principal.getUserId(), id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'EVENTS_MANAGE')")
    @Operation(summary = "Cancel/close an event (Admin)")
    public ResponseEntity<ApiResponse<Void>> cancelEvent(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        eventService.cancelOrDeleteEvent(principal.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Event cancelled", null));
    }

    @GetMapping(value = "/{id}/export", produces = "text/csv")
    @PreAuthorize("@perm.has(authentication, 'ATTENDANCE_EXPORT')")
    @Operation(summary = "Export event participant list as CSV (Admin)")
    public ResponseEntity<String> exportCsv(@PathVariable Long id) {
        String csv = adminService.exportEventParticipantsCsv(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=event-" + id + "-participants.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }
}
