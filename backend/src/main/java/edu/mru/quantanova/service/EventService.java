package edu.mru.quantanova.service;

import edu.mru.quantanova.config.AfterCommitCacheInvalidator;
import edu.mru.quantanova.config.CacheConfig;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.event.EventDtos.BulkAttendanceRequest;
import edu.mru.quantanova.dto.event.EventDtos.EventAttendanceReportDto;
import edu.mru.quantanova.dto.event.EventDtos.EventDto;
import edu.mru.quantanova.dto.event.EventDtos.EventRegistrationDto;
import edu.mru.quantanova.dto.event.EventDtos.EventRequest;
import edu.mru.quantanova.dto.event.EventDtos.UpdateAttendanceRequest;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.Team;
import edu.mru.quantanova.entity.TeamMember;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.AttendanceStatus;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import edu.mru.quantanova.entity.enums.RegistrationType;
import edu.mru.quantanova.entity.enums.TeamMemberRole;
import edu.mru.quantanova.entity.enums.TeamStatus;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.TeamMemberRepository;
import edu.mru.quantanova.repository.TeamRepository;
import edu.mru.quantanova.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final UserRepository userRepository;
    private final DomainMapper mapper;
    private final AuditService auditService;
    private AfterCommitCacheInvalidator cacheInvalidator;
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setCacheInvalidator(AfterCommitCacheInvalidator cacheInvalidator) {
        this.cacheInvalidator = cacheInvalidator;
    }

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    private void evictPublicEventsAfterCommit() {
        if (cacheInvalidator != null) {
            cacheInvalidator.evictAfterCommit(CacheConfig.CACHE_PUBLIC_EVENTS);
        }
    }

    public EventService(
            EventRepository eventRepository,
            EventRegistrationRepository registrationRepository,
            TeamRepository teamRepository,
            TeamMemberRepository teamMemberRepository,
            UserRepository userRepository,
            DomainMapper mapper,
            AuditService auditService) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    @Cacheable(
            cacheNames = CacheConfig.CACHE_PUBLIC_EVENTS,
            key = "{#status, #regStatus, #teamOnly, #pageable.pageNumber, #pageable.pageSize, #pageable.sort.toString()}",
            condition = "!#includeDrafts && (#q == null || #q.isBlank())"
    )
    @Transactional(readOnly = true)
    public PagedResponse<EventDto> listEvents(
            boolean includeDrafts,
            EventStatus status,
            RegistrationStatus regStatus,
            Boolean teamOnly,
            String q,
            Pageable pageable) {
        String cleanQuery = q != null ? q.trim() : null;
        Page<Event> page = eventRepository.searchEvents(includeDrafts, status, regStatus, teamOnly, cleanQuery, pageable);
        Map<Long, Long> registeredCounts = loadRegisteredCounts(page.getContent());
        return PagedResponse.from(page.map(e -> mapper.toEventDto(
                e, registeredCounts.getOrDefault(e.getId(), 0L))));
    }

    private Map<Long, Long> loadRegisteredCounts(List<Event> events) {
        if (events.isEmpty()) {
            return Collections.emptyMap();
        }
        List<Long> eventIds = events.stream().map(Event::getId).toList();
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : registrationRepository.countByEventIdsAndStatus(eventIds, EventRegistrationStatus.REGISTERED)) {
            counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return counts;
    }

    @Transactional(readOnly = true)
    public EventDto getEventBySlug(String slug, boolean includeDrafts) {
        Event event = eventRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        if (!includeDrafts && event.getEventStatus() == EventStatus.DRAFT) {
            throw new ResourceNotFoundException("Event not found");
        }
        long count = registrationRepository.countByEventIdAndStatus(event.getId(), EventRegistrationStatus.REGISTERED);
        return mapper.toEventDto(event, count);
    }

    @Transactional(readOnly = true)
    public EventDto getEventById(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        long count = registrationRepository.countByEventIdAndStatus(event.getId(), EventRegistrationStatus.REGISTERED);
        return mapper.toEventDto(event, count);
    }

    @Transactional
    public EventDto createEvent(Long creatorId, EventRequest request) {
        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new ResourceNotFoundException("Creator not found"));
        validateEventRules(request);

        String slug = resolveUniqueSlug(request.slug(), request.title());

        Event event = new Event();
        applyEventFields(event, request, slug);
        event.setCreatedBy(creator);
        Event saved = eventRepository.save(event);
        auditService.record(creator, "EVENT_CREATED", "events", saved.getId().toString(), null);
        evictPublicEventsAfterCommit();
        if (notificationService != null
                && (saved.getEventStatus() == EventStatus.UPCOMING || saved.getEventStatus() == EventStatus.ONGOING)) {
            notificationService.notifyAllActiveUsers(
                    creatorId,
                    NotificationCategory.EVENT,
                    "New Club Event: " + saved.getTitle(),
                    saved.getTitle() + " is scheduled at " + saved.getVenue() + ".",
                    "/events",
                    "event",
                    saved.getId());
        }
        return mapper.toEventDto(saved, 0L);
    }

    @Transactional
    public EventDto updateEvent(Long actorId, Long eventId, EventRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        validateEventRules(request);

        String slug = (request.slug() != null && !request.slug().isBlank())
                ? request.slug().trim().toLowerCase(Locale.ROOT)
                : event.getSlug();
        if (!slug.equals(event.getSlug()) && eventRepository.existsBySlug(slug)) {
            throw new DuplicateResourceException("Event slug already exists");
        }

        EventStatus previousStatus = event.getEventStatus();
        applyEventFields(event, request, slug);
        long count = registrationRepository.countByEventIdAndStatus(event.getId(), EventRegistrationStatus.REGISTERED);
        if (event.getRegistrationStatus() == RegistrationStatus.OPEN && count >= event.getSeatLimit()) {
            event.setRegistrationStatus(RegistrationStatus.FULL);
        } else if (event.getRegistrationStatus() == RegistrationStatus.FULL
                && count < event.getSeatLimit()
                && Instant.now().isBefore(event.getRegistrationDeadline())) {
            event.setRegistrationStatus(RegistrationStatus.OPEN);
        }
        Event saved = eventRepository.save(event);
        auditService.record(actor, "EVENT_UPDATED", "events", saved.getId().toString(), null);
        evictPublicEventsAfterCommit();
        if (notificationService != null) {
            boolean publishedFromDraft = previousStatus == EventStatus.DRAFT
                    && (saved.getEventStatus() == EventStatus.UPCOMING || saved.getEventStatus() == EventStatus.ONGOING);
            if (publishedFromDraft) {
                notificationService.notifyAllActiveUsers(
                        actorId,
                        NotificationCategory.EVENT,
                        "New Club Event: " + saved.getTitle(),
                        saved.getTitle() + " is now open for registration at " + saved.getVenue() + ".",
                        "/events",
                        "event",
                        saved.getId());
            } else if (saved.getEventStatus() == EventStatus.UPCOMING || saved.getEventStatus() == EventStatus.ONGOING) {
                notifyRegisteredParticipants(
                        saved.getId(),
                        actorId,
                        "Event Updated: " + saved.getTitle(),
                        "Details or schedule for \"" + saved.getTitle() + "\" were updated.",
                        "/portal/events");
            }
        }
        return mapper.toEventDto(saved, count);
    }

    @Transactional
    public void cancelOrDeleteEvent(Long actorId, Long eventId) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        event.setEventStatus(EventStatus.CANCELLED);
        event.setRegistrationStatus(RegistrationStatus.CLOSED);
        eventRepository.save(event);
        auditService.record(actor, "EVENT_CANCELLED", "events", event.getId().toString(), null);
        evictPublicEventsAfterCommit();
        if (notificationService != null) {
            notifyRegisteredParticipants(
                    event.getId(),
                    null,
                    "Event Cancelled: " + event.getTitle(),
                    "The event \"" + event.getTitle() + "\" has been cancelled.",
                    "/portal/events");
        }
    }

    @Transactional
    public EventRegistrationDto registerIndividual(Long userId, Long eventId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        validateOpenForRegistration(event);

        EventRegistration existing = registrationRepository.findByEventIdAndUserId(eventId, userId).orElse(null);
        if (existing != null && existing.getStatus() == EventRegistrationStatus.REGISTERED) {
            throw new DuplicateResourceException("You are already registered for this event");
        }

        long activeCount = registrationRepository.countByEventIdAndStatus(eventId, EventRegistrationStatus.REGISTERED);
        if (activeCount >= event.getSeatLimit()) {
            event.setRegistrationStatus(RegistrationStatus.FULL);
            eventRepository.save(event);
            throw new BusinessRuleException("EVENT_FULL", "Event seat capacity has been reached");
        }

        EventRegistration reg = existing != null ? existing : new EventRegistration();
        reg.setEvent(event);
        reg.setUser(user);
        reg.setTeam(null);
        reg.setRegistrationType(RegistrationType.INDIVIDUAL);
        reg.setStatus(EventRegistrationStatus.REGISTERED);
        reg.setAttendanceStatus(AttendanceStatus.PENDING);
        reg.setCancelledAt(null);

        EventRegistration saved = registrationRepository.save(reg);
        if (activeCount + 1 >= event.getSeatLimit()) {
            event.setRegistrationStatus(RegistrationStatus.FULL);
            eventRepository.save(event);
        }

        auditService.record(user, "EVENT_REGISTERED_INDIVIDUAL", "event_registrations", saved.getId().toString(), null);
        evictPublicEventsAfterCommit();
        if (notificationService != null) {
            notificationService.notifyUser(
                    user,
                    NotificationCategory.EVENT,
                    "Event Registration Confirmed",
                    "You are registered for \"" + event.getTitle() + "\".",
                    "/portal/events",
                    "event_registration",
                    saved.getId());
        }
        return mapper.toRegistrationDto(saved);
    }

    @Transactional
    public EventRegistrationDto cancelRegistration(Long actorId, boolean isAdmin, Long registrationId) {
        EventRegistration reg = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found"));

        if (!isAdmin && !reg.getUser().getId().equals(actorId)) {
            throw new AccessDeniedException("Cannot cancel another user's registration");
        }
        if (reg.getStatus() == EventRegistrationStatus.CANCELLED) {
            throw new BusinessRuleException("ALREADY_CANCELLED", "Registration is already cancelled");
        }

        Event event = eventRepository.findByIdForUpdate(reg.getEvent().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        if (!isAdmin) {
            if (!event.isCancellationAllowed()) {
                throw new BusinessRuleException("CANCELLATION_DISABLED", "Cancellation is not permitted for this event");
            }
            Instant cutoff = event.getEventDatetime().minus(event.getCancellationCutoffHours(), ChronoUnit.HOURS);
            if (Instant.now().isAfter(cutoff)) {
                throw new BusinessRuleException("CANCELLATION_CUTOFF_PASSED", "Cancellation window has closed");
            }
        }

        Long teamId = reg.getTeam() != null ? reg.getTeam().getId() : null;
        User cancellingUser = reg.getUser();
        reg.setStatus(EventRegistrationStatus.CANCELLED);
        reg.setCancelledAt(Instant.now());
        if (teamId != null) {
            reg.setTeam(null);
        }
        EventRegistration saved = registrationRepository.save(reg);

        if (teamId != null) {
            // Consistent lock order everywhere: Event lock already held above, acquire Team lock second.
            Team team = teamRepository.findByIdForUpdate(teamId)
                    .orElseThrow(() -> new ResourceNotFoundException("Team not found"));
            boolean wasLeader = team.getLeaderUser() != null
                    && team.getLeaderUser().getId().equals(cancellingUser.getId());

            teamMemberRepository.deleteByTeamIdAndUserId(team.getId(), cancellingUser.getId());
            List<TeamMember> remaining = teamMemberRepository.findByTeamIdOrderByJoinedAtAscIdAsc(team.getId())
                    .stream()
                    .filter(tm -> !tm.getUser().getId().equals(cancellingUser.getId()))
                    .toList();

            if (remaining.isEmpty()) {
                team.setStatus(TeamStatus.CANCELLED);
                auditService.record(cancellingUser, "TEAM_CANCELLED_EMPTY", "teams", team.getId().toString(), null);
            } else {
                if (wasLeader) {
                    TeamMember successor = remaining.get(0);
                    successor.setMemberRole(TeamMemberRole.LEADER);
                    teamMemberRepository.save(successor);
                    team.setLeaderUser(successor.getUser());
                    auditService.record(
                            cancellingUser,
                            "TEAM_LEADERSHIP_TRANSFERRED",
                            "teams",
                            team.getId().toString(),
                            "{\"previousLeaderId\":" + cancellingUser.getId()
                                    + ",\"newLeaderId\":" + successor.getUser().getId() + "}");
                }
                if (remaining.size() < event.getMinTeamSize() && team.getStatus() == TeamStatus.CONFIRMED) {
                    team.setStatus(TeamStatus.FORMING);
                }
            }
            teamRepository.save(team);
        }

        if (event.getRegistrationStatus() == RegistrationStatus.FULL
                && Instant.now().isBefore(event.getRegistrationDeadline())) {
            event.setRegistrationStatus(RegistrationStatus.OPEN);
            eventRepository.save(event);
        }
        evictPublicEventsAfterCommit();
        if (notificationService != null) {
            notificationService.notifyUser(
                    cancellingUser,
                    NotificationCategory.EVENT,
                    "Event Registration Cancelled",
                    "Your registration for \"" + event.getTitle() + "\" has been cancelled.",
                    "/portal/events",
                    "event_registration",
                    saved.getId());
        }
        return mapper.toRegistrationDto(saved);
    }

    @Transactional(readOnly = true)
    public List<EventRegistrationDto> getMyRegistrations(Long userId) {
        return registrationRepository.findByUserIdWithDetailsOrderByRegisteredAtDesc(userId)
                .stream()
                .map(mapper::toRegistrationDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventRegistrationDto> getEventParticipants(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found");
        }
        return registrationRepository.findByEventIdWithDetailsOrderByRegisteredAtAsc(eventId)
                .stream()
                .map(mapper::toRegistrationDto)
                .toList();
    }

    @Transactional
    public EventRegistrationDto updateAttendance(Long actorId, Long registrationId, UpdateAttendanceRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        EventRegistration reg = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found"));
        reg.setAttendanceStatus(request.attendanceStatus());
        EventRegistration saved = registrationRepository.save(reg);
        auditService.record(actor, "ATTENDANCE_UPDATED", "event_registrations", saved.getId().toString(),
                "{\"attendance\":\"" + request.attendanceStatus().name() + "\"}");
        if (notificationService != null) {
            notificationService.notifyUser(
                    saved.getUser(),
                    NotificationCategory.EVENT,
                    "Attendance Updated: " + saved.getEvent().getTitle(),
                    "Your attendance status for \"" + saved.getEvent().getTitle() + "\" is " + request.attendanceStatus().name() + ".",
                    "/portal/events",
                    "event_registration",
                    saved.getId());
        }
        return mapper.toRegistrationDto(saved);
    }

    @Transactional
    public List<EventRegistrationDto> updateAttendanceBulk(Long actorId, Long eventId, BulkAttendanceRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found");
        }
        List<EventRegistration> regs = registrationRepository.findAllById(request.registrationIds());
        for (EventRegistration reg : regs) {
            if (!reg.getEvent().getId().equals(eventId)) {
                throw new BusinessRuleException("EVENT_MISMATCH", "Registration " + reg.getId() + " does not belong to event " + eventId);
            }
            reg.setAttendanceStatus(request.attendanceStatus());
        }
        List<EventRegistration> saved = registrationRepository.saveAll(regs);
        auditService.record(actor, "ATTENDANCE_BULK_UPDATED", "events", eventId.toString(),
                "{\"count\":" + saved.size() + ",\"attendance\":\"" + request.attendanceStatus().name() + "\"}");
        if (notificationService != null) {
            for (EventRegistration reg : saved) {
                notificationService.notifyUser(
                        reg.getUser(),
                        NotificationCategory.EVENT,
                        "Attendance Updated: " + reg.getEvent().getTitle(),
                        "Your attendance status for \"" + reg.getEvent().getTitle() + "\" is " + request.attendanceStatus().name() + ".",
                        "/portal/events",
                        "event_registration",
                        reg.getId());
            }
        }
        return saved.stream().map(mapper::toRegistrationDto).toList();
    }

    private void notifyRegisteredParticipants(Long eventId, Long excludeUserId, String title, String message, String linkPath) {
        List<EventRegistration> registrations =
                registrationRepository.findByEventIdAndStatusOrderByRegisteredAtAsc(eventId, EventRegistrationStatus.REGISTERED);
        for (EventRegistration reg : registrations) {
            if (reg.getUser() == null || (excludeUserId != null && reg.getUser().getId().equals(excludeUserId))) {
                continue;
            }
            notificationService.notifyUser(reg.getUser(), NotificationCategory.EVENT, title, message, linkPath, "event", eventId);
        }
    }

    @Transactional(readOnly = true)
    public EventAttendanceReportDto getAttendanceReport(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        List<EventRegistration> regs = registrationRepository.findByEventIdOrderByRegisteredAtAsc(eventId);
        long activeCount = 0;
        long cancelledCount = 0;
        long presentCount = 0;
        long absentCount = 0;
        long pendingCount = 0;
        for (EventRegistration reg : regs) {
            if (reg.getStatus() == EventRegistrationStatus.CANCELLED) {
                cancelledCount++;
                continue;
            }
            activeCount++;
            switch (reg.getAttendanceStatus()) {
                case PRESENT -> presentCount++;
                case ABSENT -> absentCount++;
                case PENDING -> pendingCount++;
            }
        }
        double rate = activeCount > 0 ? Math.round((presentCount * 1000.0) / activeCount) / 10.0 : 0.0;
        return new EventAttendanceReportDto(
                event.getId(),
                event.getTitle(),
                event.getSeatLimit(),
                activeCount,
                cancelledCount,
                presentCount,
                absentCount,
                pendingCount,
                rate
        );
    }

    public void validateOpenForRegistration(Event event) {
        if (event.getEventStatus() != EventStatus.UPCOMING && event.getEventStatus() != EventStatus.ONGOING) {
            throw new BusinessRuleException("EVENT_NOT_ACTIVE", "Event is not open for registration");
        }
        if (event.getRegistrationStatus() != RegistrationStatus.OPEN) {
            throw new BusinessRuleException("REGISTRATION_CLOSED", "Registration is " + event.getRegistrationStatus());
        }
        if (Instant.now().isAfter(event.getRegistrationDeadline())) {
            throw new BusinessRuleException("DEADLINE_PASSED", "Event registration deadline has passed");
        }
    }

    private void validateEventRules(EventRequest request) {
        if (request.registrationDeadline().isAfter(request.eventDatetime())) {
            throw new BusinessRuleException("INVALID_DEADLINE", "Registration deadline must be before event start time");
        }
        if (request.eventEndDatetime() != null && !request.eventEndDatetime().isAfter(request.eventDatetime())) {
            throw new BusinessRuleException("INVALID_EVENT_TIME", "Event end time must be after event start time");
        }
        if (request.minTeamSize() > request.maxTeamSize()) {
            throw new BusinessRuleException("INVALID_TEAM_SIZE", "Minimum team size cannot exceed maximum team size");
        }
    }

    private void applyEventFields(Event event, EventRequest request, String slug) {
        event.setTitle(request.title().trim());
        event.setSlug(slug);
        event.setDescription(request.description().trim());
        event.setPosterUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.posterUrl(), "Event poster URL"));
        event.setEventDatetime(request.eventDatetime());
        event.setEventEndDatetime(request.eventEndDatetime());
        event.setVenue(request.venue().trim());
        event.setEligibility(request.eligibility().trim());
        event.setRegistrationDeadline(request.registrationDeadline());
        event.setSeatLimit(request.seatLimit());
        event.setAllowTeamRegistration(request.allowTeamRegistration());
        event.setMinTeamSize(request.minTeamSize());
        event.setMaxTeamSize(request.maxTeamSize());
        event.setCancellationAllowed(request.cancellationAllowed());
        event.setCancellationCutoffHours(request.cancellationCutoffHours());
        event.setRegistrationStatus(request.registrationStatus() != null ? request.registrationStatus() : RegistrationStatus.OPEN);
        event.setEventStatus(request.eventStatus() != null ? request.eventStatus() : EventStatus.UPCOMING);
    }

    private String resolveUniqueSlug(String requestedSlug, String title) {
        String base = (requestedSlug != null && !requestedSlug.isBlank() ? requestedSlug : title)
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        String candidate = base.isBlank() ? "event" : base;
        int suffix = 1;
        while (eventRepository.existsBySlug(candidate)) {
            candidate = base + "-" + (++suffix);
        }
        return candidate;
    }
}
