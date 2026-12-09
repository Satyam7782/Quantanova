package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import edu.mru.quantanova.dto.event.EventDtos.EventRequest;
import edu.mru.quantanova.dto.event.EventDtos.JoinTeamRequest;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.Team;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
import edu.mru.quantanova.entity.enums.TeamStatus;
import edu.mru.quantanova.exception.BusinessRuleException;
import edu.mru.quantanova.exception.DuplicateResourceException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.TeamMemberRepository;
import edu.mru.quantanova.repository.TeamRepository;
import edu.mru.quantanova.repository.UserRepository;
import edu.mru.quantanova.service.AuditService;
import edu.mru.quantanova.service.EventService;
import edu.mru.quantanova.service.TeamService;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class EventAndTeamServiceTest {

    @Mock private EventRepository eventRepository;
    @Mock private EventRegistrationRepository registrationRepository;
    @Mock private UserRepository userRepository;
    @Mock private TeamRepository teamRepository;
    @Mock private TeamMemberRepository teamMemberRepository;
    @Mock private AuditService auditService;

    @Test
    void createEventRejectsDeadlineAfterStartOrEndBeforeStart() {
        EventService service = new EventService(
                eventRepository, registrationRepository, teamRepository, teamMemberRepository,
                userRepository, new DomainMapper(), auditService);

        User admin = new User();
        ReflectionTestUtils.setField(admin, "id", 1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        Instant now = Instant.now();
        EventRequest badDeadline = new EventRequest(
                "Workshop", "workshop", "Desc", null,
                now.plus(1, ChronoUnit.DAYS), now.plus(1, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS), "Hall", "All",
                now.plus(2, ChronoUnit.DAYS), 60, false, 1, 1, true, 24,
                RegistrationStatus.OPEN, EventStatus.UPCOMING);

        assertThrows(BusinessRuleException.class, () -> service.createEvent(1L, badDeadline));

        EventRequest badEndTime = new EventRequest(
                "Workshop 2", "workshop-2", "Desc", null,
                now.plus(2, ChronoUnit.DAYS), now.plus(2, ChronoUnit.DAYS).minus(1, ChronoUnit.HOURS), "Hall", "All",
                now.plus(1, ChronoUnit.DAYS), 60, false, 1, 1, true, 24,
                RegistrationStatus.OPEN, EventStatus.UPCOMING);

        BusinessRuleException timeEx = assertThrows(BusinessRuleException.class, () -> service.createEvent(1L, badEndTime));
        assertEquals("INVALID_EVENT_TIME", timeEx.getCode());
    }

    @Test
    void registerIndividualPreventsDuplicateAndRespectsSeatLimit() {
        EventService service = new EventService(
                eventRepository, registrationRepository, teamRepository, teamMemberRepository,
                userRepository, new DomainMapper(), auditService);

        User user = new User();
        ReflectionTestUtils.setField(user, "id", 5L);

        Event event = new Event();
        ReflectionTestUtils.setField(event, "id", 100L);
        event.setEventStatus(EventStatus.UPCOMING);
        event.setRegistrationStatus(RegistrationStatus.OPEN);
        event.setRegistrationDeadline(Instant.now().plus(2, ChronoUnit.DAYS));
        event.setSeatLimit(50);

        EventRegistration existing = new EventRegistration();
        existing.setStatus(EventRegistrationStatus.REGISTERED);

        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(event));
        when(registrationRepository.findByEventIdAndUserId(100L, 5L)).thenReturn(Optional.of(existing));

        assertThrows(DuplicateResourceException.class, () -> service.registerIndividual(5L, 100L));

        when(registrationRepository.findByEventIdAndUserId(100L, 5L)).thenReturn(Optional.empty());
        when(registrationRepository.countByEventIdAndStatus(100L, EventRegistrationStatus.REGISTERED)).thenReturn(50L);

        BusinessRuleException fullEx = assertThrows(BusinessRuleException.class, () -> service.registerIndividual(5L, 100L));
        assertEquals("EVENT_FULL", fullEx.getCode());
    }

    @Test
    void joinTeamEnforcesMaxTeamSizeRestriction() {
        EventService eventService = new EventService(
                eventRepository, registrationRepository, teamRepository, teamMemberRepository,
                userRepository, new DomainMapper(), auditService);
        TeamService teamService = new TeamService(
                teamRepository, teamMemberRepository, eventRepository, registrationRepository,
                userRepository, eventService, new DomainMapper(), auditService);

        User student = new User();
        ReflectionTestUtils.setField(student, "id", 8L);

        Event event = new Event();
        ReflectionTestUtils.setField(event, "id", 200L);
        event.setAllowTeamRegistration(true);
        event.setMinTeamSize(6);
        event.setMaxTeamSize(7);
        event.setSeatLimit(60);
        event.setEventStatus(EventStatus.UPCOMING);
        event.setRegistrationStatus(RegistrationStatus.OPEN);
        event.setRegistrationDeadline(Instant.now().plus(3, ChronoUnit.DAYS));

        Team team = new Team();
        ReflectionTestUtils.setField(team, "id", 300L);
        team.setEvent(event);
        team.setTeamCode("QN-ABC123");
        team.setStatus(TeamStatus.CONFIRMED);

        when(userRepository.findById(8L)).thenReturn(Optional.of(student));
        when(teamRepository.findByTeamCode("QN-ABC123")).thenReturn(Optional.of(team));
        when(eventRepository.findByIdForUpdate(200L)).thenReturn(Optional.of(event));
        when(teamRepository.findByIdForUpdate(300L)).thenReturn(Optional.of(team));
        when(teamMemberRepository.existsByTeamIdAndUserId(300L, 8L)).thenReturn(false);
        when(registrationRepository.findByEventIdAndUserId(200L, 8L)).thenReturn(Optional.empty());
        when(teamMemberRepository.countByTeamId(300L)).thenReturn(7L);

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> teamService.joinTeam(8L, new JoinTeamRequest("QN-ABC123")));
        assertEquals("TEAM_SIZE_EXCEEDED", ex.getCode());
    }
}
