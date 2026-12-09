package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.event.EventDtos.EventDto;
import edu.mru.quantanova.dto.event.EventDtos.EventRequest;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.security.CustomUserDetails;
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
    @Operation(summary = "List club events (paginated)")
    public ResponseEntity<ApiResponse<PagedResponse<EventDto>>> list(
            @RequestParam(required = false) EventStatus status,
            @PageableDefault(size = 20, sort = "eventDatetime") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok("Events loaded", eventService.listEvents(status, pageable)));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get event details by slug")
    public ResponseEntity<ApiResponse<EventDto>> getBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.ok("Event loaded", eventService.getEventBySlug(slug)));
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
