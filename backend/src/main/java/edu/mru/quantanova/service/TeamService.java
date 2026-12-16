package edu.mru.quantanova.service;

import edu.mru.quantanova.config.AfterCommitCacheInvalidator;
import edu.mru.quantanova.config.CacheConfig;
import edu.mru.quantanova.dto.event.EventDtos.AddTeamMemberRequest;
import edu.mru.quantanova.dto.event.EventDtos.CreateTeamRequest;
import edu.mru.quantanova.dto.event.EventDtos.JoinTeamRequest;
import edu.mru.quantanova.dto.event.EventDtos.TeamDto;
import edu.mru.quantanova.dto.event.EventDtos.UpdateTeamStatusRequest;
import org.springframework.security.access.AccessDeniedException;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.Team;
import edu.mru.quantanova.entity.TeamMember;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.AttendanceStatus;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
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
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();

    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final EventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final UserRepository userRepository;
    private final EventService eventService;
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

    public TeamService(
            TeamRepository teamRepository,
            TeamMemberRepository teamMemberRepository,
            EventRepository eventRepository,
            EventRegistrationRepository registrationRepository,
            UserRepository userRepository,
            EventService eventService,
            DomainMapper mapper,
            AuditService auditService) {
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
        this.eventService = eventService;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    @Transactional
    public TeamDto createTeam(Long userId, CreateTeamRequest request) {
        User leader = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Event event = eventRepository.findByIdForUpdate(request.eventId())
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));

        if (!event.isAllowTeamRegistration()) {
            throw new BusinessRuleException("TEAM_NOT_ALLOWED", "This event supports individual registration only");
        }
        eventService.validateOpenForRegistration(event);

        if (teamRepository.existsByEventIdAndTeamNameIgnoreCase(event.getId(), request.teamName().trim())) {
            throw new DuplicateResourceException("A team with this name already exists for this event");
        }

        ensureNotAlreadyRegistered(event.getId(), userId);
        ensureCapacityAvailable(event);

        Team team = new Team();
        team.setEvent(event);
        team.setTeamName(request.teamName().trim());
        team.setTeamCode(generateUniqueTeamCode());
        team.setLeaderUser(leader);
        team.setStatus(event.getMinTeamSize() <= 1 ? TeamStatus.CONFIRMED : TeamStatus.FORMING);
        Team savedTeam = teamRepository.save(team);

        TeamMember tm = new TeamMember();
        tm.setTeam(savedTeam);
        tm.setUser(leader);
        tm.setMemberRole(TeamMemberRole.LEADER);
        teamMemberRepository.save(tm);

        registerTeamParticipant(event, leader, savedTeam);
        auditService.record(leader, "TEAM_CREATED", "teams", savedTeam.getId().toString(), null);
        evictPublicEventsAfterCommit();
        if (notificationService != null) {
            notificationService.notifyUser(
                    leader,
                    NotificationCategory.EVENT,
                    "Team Created: " + savedTeam.getTeamName(),
                    "Your team \"" + savedTeam.getTeamName() + "\" for \"" + event.getTitle()
                            + "\" is registered. Invite code: " + savedTeam.getTeamCode(),
                    "/portal/teams",
                    "team",
                    savedTeam.getId());
        }
        return mapper.toTeamDto(savedTeam, teamMemberRepository.findByTeamIdWithDetails(savedTeam.getId()));
    }

    @Transactional
    public TeamDto joinTeam(Long userId, JoinTeamRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Team teamLookup = teamRepository.findByTeamCode(request.teamCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid team invite code"));

        // Consistent global lock order: acquire Event lock FIRST, then Team lock SECOND to prevent deadlocks.
        Event event = eventRepository.findByIdForUpdate(teamLookup.getEvent().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        Team team = teamRepository.findByIdForUpdate(teamLookup.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid team invite code"));

        if (team.getStatus() == TeamStatus.CANCELLED) {
            throw new BusinessRuleException("TEAM_CANCELLED", "This team has been cancelled");
        }
        eventService.validateOpenForRegistration(event);

        if (teamMemberRepository.existsByTeamIdAndUserId(team.getId(), userId)) {
            throw new DuplicateResourceException("You are already a member of this team");
        }
        ensureNotAlreadyRegistered(event.getId(), userId);

        long currentTeamSize = teamMemberRepository.countByTeamId(team.getId());
        if (currentTeamSize >= event.getMaxTeamSize()) {
            throw new BusinessRuleException(
                    "TEAM_SIZE_EXCEEDED",
                    "Team has reached the maximum size of " + event.getMaxTeamSize() + " participants");
        }

        ensureCapacityAvailable(event);

        TeamMember tm = new TeamMember();
        tm.setTeam(team);
        tm.setUser(user);
        tm.setMemberRole(TeamMemberRole.MEMBER);
        teamMemberRepository.save(tm);

        if (currentTeamSize + 1 >= event.getMinTeamSize() && team.getStatus() == TeamStatus.FORMING) {
            team.setStatus(TeamStatus.CONFIRMED);
            teamRepository.save(team);
        }

        registerTeamParticipant(event, user, team);
        auditService.record(user, "TEAM_JOINED", "teams", team.getId().toString(), null);
        evictPublicEventsAfterCommit();
        if (notificationService != null) {
            notificationService.notifyUser(
                    user,
                    NotificationCategory.EVENT,
                    "Joined Team: " + team.getTeamName(),
                    "You joined team \"" + team.getTeamName() + "\" for \"" + event.getTitle() + "\".",
                    "/portal/teams",
                    "team",
                    team.getId());
            if (team.getLeaderUser() != null && !team.getLeaderUser().getId().equals(userId)) {
                notificationService.notifyUser(
                        team.getLeaderUser(),
                        NotificationCategory.EVENT,
                        "New Team Member Joined",
                        user.getFullName() + " joined your team \"" + team.getTeamName() + "\".",
                        "/portal/teams",
                        "team",
                        team.getId());
            }
        }
        return mapper.toTeamDto(team, teamMemberRepository.findByTeamIdWithDetails(team.getId()));
    }

    @Transactional(readOnly = true)
    public List<TeamDto> getMyTeams(Long userId) {
        List<Long> teamIds = teamMemberRepository.findTeamIdsByUserId(userId);
        if (teamIds.isEmpty()) {
            return List.of();
        }
        Map<Long, List<TeamMember>> membersByTeam = teamMemberRepository.findByTeamIdInWithDetails(teamIds)
                .stream()
                .collect(Collectors.groupingBy(tm -> tm.getTeam().getId(), LinkedHashMap::new, Collectors.toList()));
        return membersByTeam.values().stream()
                .map(members -> mapper.toTeamDto(members.get(0).getTeam(), members))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TeamDto> getTeamsByEvent(Long eventId) {
        List<Team> teams = teamRepository.findByEventIdWithDetails(eventId);
        if (teams.isEmpty()) {
            return List.of();
        }
        List<Long> teamIds = teams.stream().map(Team::getId).toList();
        Map<Long, List<TeamMember>> membersByTeam = teamMemberRepository.findByTeamIdInWithDetails(teamIds)
                .stream()
                .collect(Collectors.groupingBy(tm -> tm.getTeam().getId(), LinkedHashMap::new, Collectors.toList()));
        return teams.stream()
                .map(t -> mapper.toTeamDto(t, membersByTeam.getOrDefault(t.getId(), List.of())))
                .toList();
    }

    @Transactional
    public TeamDto addMemberByIdentifier(Long actorId, boolean isAdmin, Long teamId, AddTeamMemberRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Team teamLookup = teamRepository.findById(teamId)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found"));

        // Consistent global lock order: acquire Event lock FIRST, then Team lock SECOND to prevent deadlocks.
        Event event = eventRepository.findByIdForUpdate(teamLookup.getEvent().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        Team team = teamRepository.findByIdForUpdate(teamId)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found"));

        if (!isAdmin && !team.getLeaderUser().getId().equals(actorId)) {
            throw new AccessDeniedException("Only team leaders or administrators can add teammates");
        }
        if (team.getStatus() == TeamStatus.CANCELLED) {
            throw new BusinessRuleException("TEAM_CANCELLED", "This team has been cancelled");
        }
        eventService.validateOpenForRegistration(event);

        String identifier = request.identifier().trim();
        User target = userRepository.findByEmailIgnoreCase(identifier)
                .or(() -> userRepository.findByStudentIdIgnoreCase(identifier))
                .orElseThrow(() -> new ResourceNotFoundException("No student account found for identifier: " + identifier));

        if (teamMemberRepository.existsByTeamIdAndUserId(team.getId(), target.getId())) {
            throw new DuplicateResourceException("Student is already a member of this team");
        }
        ensureNotAlreadyRegistered(event.getId(), target.getId());

        long currentTeamSize = teamMemberRepository.countByTeamId(team.getId());
        if (currentTeamSize >= event.getMaxTeamSize()) {
            throw new BusinessRuleException(
                    "TEAM_SIZE_EXCEEDED",
                    "Team has reached the maximum size of " + event.getMaxTeamSize() + " participants");
        }

        ensureCapacityAvailable(event);

        TeamMember tm = new TeamMember();
        tm.setTeam(team);
        tm.setUser(target);
        tm.setMemberRole(TeamMemberRole.MEMBER);
        teamMemberRepository.save(tm);

        if (currentTeamSize + 1 >= event.getMinTeamSize() && team.getStatus() == TeamStatus.FORMING) {
            team.setStatus(TeamStatus.CONFIRMED);
            teamRepository.save(team);
        }

        registerTeamParticipant(event, target, team);
        auditService.record(actor, "TEAM_MEMBER_ADDED", "teams", team.getId().toString(),
                "{\"addedUserId\":" + target.getId() + "}");
        evictPublicEventsAfterCommit();
        return mapper.toTeamDto(team, teamMemberRepository.findByTeamIdWithDetails(team.getId()));
    }

    @Transactional
    public TeamDto updateTeamStatus(Long actorId, Long teamId, UpdateTeamStatusRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Team team = teamRepository.findByIdForUpdate(teamId)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found"));
        team.setStatus(request.status());
        Team saved = teamRepository.save(team);
        auditService.record(actor, "TEAM_STATUS_UPDATED", "teams", saved.getId().toString(),
                "{\"status\":\"" + request.status().name() + "\"}");
        evictPublicEventsAfterCommit();
        return mapper.toTeamDto(saved, teamMemberRepository.findByTeamIdWithDetails(saved.getId()));
    }

    private void ensureNotAlreadyRegistered(Long eventId, Long userId) {
        registrationRepository.findByEventIdAndUserId(eventId, userId).ifPresent(existing -> {
            if (existing.getStatus() == EventRegistrationStatus.REGISTERED) {
                throw new DuplicateResourceException("You are already registered for this event");
            }
        });
    }

    private void ensureCapacityAvailable(Event event) {
        long activeCount = registrationRepository.countByEventIdAndStatus(event.getId(), EventRegistrationStatus.REGISTERED);
        if (activeCount >= event.getSeatLimit()) {
            event.setRegistrationStatus(RegistrationStatus.FULL);
            eventRepository.save(event);
            throw new BusinessRuleException("EVENT_FULL", "Event seat capacity has been reached");
        }
    }

    private void registerTeamParticipant(Event event, User user, Team team) {
        long activeCount = registrationRepository.countByEventIdAndStatus(event.getId(), EventRegistrationStatus.REGISTERED);
        EventRegistration reg = registrationRepository.findByEventIdAndUserId(event.getId(), user.getId())
                .orElseGet(EventRegistration::new);
        reg.setEvent(event);
        reg.setUser(user);
        reg.setTeam(team);
        reg.setRegistrationType(RegistrationType.TEAM);
        reg.setStatus(EventRegistrationStatus.REGISTERED);
        reg.setAttendanceStatus(AttendanceStatus.PENDING);
        reg.setCancelledAt(null);
        registrationRepository.save(reg);

        if (activeCount + 1 >= event.getSeatLimit()) {
            event.setRegistrationStatus(RegistrationStatus.FULL);
            eventRepository.save(event);
        }
    }

    private String generateUniqueTeamCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder("QN-");
            for (int i = 0; i < 6; i++) {
                sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (teamRepository.findByTeamCode(code).isPresent());
        return code;
    }
}
