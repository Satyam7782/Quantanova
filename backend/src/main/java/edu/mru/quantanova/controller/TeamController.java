package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.event.EventDtos.AddTeamMemberRequest;
import edu.mru.quantanova.dto.event.EventDtos.CreateTeamRequest;
import edu.mru.quantanova.dto.event.EventDtos.JoinTeamRequest;
import edu.mru.quantanova.dto.event.EventDtos.TeamDto;
import edu.mru.quantanova.dto.event.EventDtos.UpdateTeamStatusRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import edu.mru.quantanova.service.TeamService;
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
@RequestMapping("/api/v1/teams")
@Tag(name = "Teams", description = "Team creation, invite-code joining, and event team rosters")
public class TeamController {

    private final TeamService teamService;

    public TeamController(TeamService teamService) {
        this.teamService = teamService;
    }

    @PostMapping
    @Operation(summary = "Create a new team for a team-enabled event")
    public ResponseEntity<ApiResponse<TeamDto>> createTeam(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody CreateTeamRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Team created", teamService.createTeam(principal.getUserId(), request)));
    }

    @PostMapping("/join")
    @Operation(summary = "Join an existing team using invite code")
    public ResponseEntity<ApiResponse<TeamDto>> joinTeam(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody JoinTeamRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Joined team", teamService.joinTeam(principal.getUserId(), request)));
    }

    @GetMapping("/me")
    @Operation(summary = "Get teams joined by current student")
    public ResponseEntity<ApiResponse<List<TeamDto>>> myTeams(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok("Teams loaded", teamService.getMyTeams(principal.getUserId())));
    }

    @GetMapping("/event/{eventId}")
    @PreAuthorize("@perm.has(authentication, 'TEAMS_MANAGE') or @perm.has(authentication, 'EVENTS_MANAGE')")
    @Operation(summary = "List teams for an event (Admin)")
    public ResponseEntity<ApiResponse<List<TeamDto>>> eventTeams(@PathVariable Long eventId) {
        return ResponseEntity.ok(ApiResponse.ok("Event teams loaded", teamService.getTeamsByEvent(eventId)));
    }

    @PostMapping("/{id}/members")
    @Operation(summary = "Add a registered student to a team by Student ID or Email (Leader or Admin)")
    public ResponseEntity<ApiResponse<TeamDto>> addMember(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody AddTeamMemberRequest request) {
        boolean isAdmin = RolePermissions.hasPermission(principal.getRole(), Permission.TEAMS_MANAGE);
        return ResponseEntity.ok(ApiResponse.ok(
                "Teammate added", teamService.addMemberByIdentifier(principal.getUserId(), isAdmin, id, request)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("@perm.has(authentication, 'TEAMS_MANAGE')")
    @Operation(summary = "Update team status (Admin)")
    public ResponseEntity<ApiResponse<TeamDto>> updateStatus(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateTeamStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Team status updated", teamService.updateTeamStatus(principal.getUserId(), id, request)));
    }
}
