package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.membership.MembershipDtos.MemberDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.UpdateMemberStatusRequest;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.MembershipService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/members")
@Tag(name = "Members", description = "Confirmed club members directory")
public class MemberController {

    private final MembershipService membershipService;

    public MemberController(MembershipService membershipService) {
        this.membershipService = membershipService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current user's confirmed membership")
    public ResponseEntity<ApiResponse<MemberDto>> myMembership(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Membership loaded",
                membershipService.getMyMembership(principal.getUserId())));
    }

    @GetMapping
    @PreAuthorize("@perm.has(authentication, 'MEMBERS_READ')")
    @Operation(summary = "List club members (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<MemberDto>>> listMembers(
            @RequestParam(required = false) MemberStatus status,
            @PageableDefault(size = 20, sort = "joinedDate") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Members loaded",
                membershipService.listMembers(status, pageable)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("@perm.has(authentication, 'MEMBERS_MANAGE')")
    @Operation(summary = "Update member status (Admin)")
    public ResponseEntity<ApiResponse<MemberDto>> updateStatus(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateMemberStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Member status updated",
                membershipService.updateMemberStatus(principal.getUserId(), id, request)));
    }
}
