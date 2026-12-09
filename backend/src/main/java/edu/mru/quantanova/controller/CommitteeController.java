package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.content.ContentDtos.CommitteeMemberDto;
import edu.mru.quantanova.dto.content.ContentDtos.CommitteeRequest;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.ContentService;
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
@RequestMapping("/api/v1/committee")
@Tag(name = "Committee", description = "Executive committee and faculty advisors")
public class CommitteeController {

    private final ContentService contentService;

    public CommitteeController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List active committee members")
    public ResponseEntity<ApiResponse<List<CommitteeMemberDto>>> list(
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        return ResponseEntity.ok(ApiResponse.ok("Committee loaded", contentService.listCommittee(includeInactive)));
    }

    @PostMapping
    @PreAuthorize("@perm.has(authentication, 'COMMITTEE_MANAGE')")
    @Operation(summary = "Add a committee member (Admin)")
    public ResponseEntity<ApiResponse<CommitteeMemberDto>> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody CommitteeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Committee member added", contentService.createCommitteeMember(principal.getUserId(), request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'COMMITTEE_MANAGE')")
    @Operation(summary = "Edit committee member details, designation, bio, or archive state (Admin)")
    public ResponseEntity<ApiResponse<CommitteeMemberDto>> update(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody CommitteeRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Committee member updated", contentService.updateCommitteeMember(principal.getUserId(), id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@perm.has(authentication, 'COMMITTEE_MANAGE')")
    @Operation(summary = "Delete a committee member record (Admin)")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id) {
        contentService.deleteCommitteeMember(principal.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Committee member removed", null));
    }
}
