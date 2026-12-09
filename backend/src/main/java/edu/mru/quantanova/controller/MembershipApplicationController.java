package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.membership.MembershipDtos.MembershipApplicationDto;
import edu.mru.quantanova.dto.membership.MembershipDtos.ReviewApplicationRequest;
import edu.mru.quantanova.dto.membership.MembershipDtos.SubmitApplicationRequest;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.MembershipService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/membership-applications")
@Tag(name = "Membership Applications", description = "Student membership submission and admin review workflow")
public class MembershipApplicationController {

    private final MembershipService membershipService;

    public MembershipApplicationController(MembershipService membershipService) {
        this.membershipService = membershipService;
    }

    @PostMapping
    @Operation(summary = "Submit a student membership application")
    public ResponseEntity<ApiResponse<MembershipApplicationDto>> submit(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody SubmitApplicationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Membership application submitted",
                membershipService.submitApplication(principal.getUserId(), request)));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current student's membership applications")
    public ResponseEntity<ApiResponse<List<MembershipApplicationDto>>> myApplications(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Applications loaded",
                membershipService.getMyApplications(principal.getUserId())));
    }

    @GetMapping
    @PreAuthorize("@perm.has(authentication, 'APPLICATIONS_REVIEW') or @perm.has(authentication, 'MEMBERS_READ')")
    @Operation(summary = "List and filter membership applications (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<MembershipApplicationDto>>> listAll(
            @RequestParam(required = false) ApplicationStatus status,
            @RequestParam(required = false) MembershipCategory category,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Applications loaded",
                membershipService.listApplications(status, category, q, pageable)));
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("@perm.has(authentication, 'APPLICATIONS_REVIEW')")
    @Operation(summary = "Approve or reject a membership application (Admin)")
    public ResponseEntity<ApiResponse<MembershipApplicationDto>> review(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody ReviewApplicationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Application reviewed",
                membershipService.reviewApplication(principal.getUserId(), id, request)));
    }
}
