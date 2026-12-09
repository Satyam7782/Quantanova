package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.ContactMessageDto;
import edu.mru.quantanova.dto.content.ContentDtos.ContactRequest;
import edu.mru.quantanova.dto.content.ContentDtos.UpdateContactStatusRequest;
import edu.mru.quantanova.entity.enums.ContactMessageStatus;
import edu.mru.quantanova.security.CustomUserDetails;
import edu.mru.quantanova.service.ContactService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/contact")
@Tag(name = "Contact", description = "Public contact intake and admin inbox management")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping
    @Operation(summary = "Submit a public contact or collaboration inquiry")
    public ResponseEntity<ApiResponse<ContactMessageDto>> submit(@Valid @RequestBody ContactRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Message received", contactService.submitMessage(request)));
    }

    @GetMapping
    @PreAuthorize("@perm.has(authentication, 'CONTACT_MANAGE')")
    @Operation(summary = "List and filter contact and collaboration messages (Admin)")
    public ResponseEntity<ApiResponse<PagedResponse<ContactMessageDto>>> list(
            @RequestParam(required = false) ContactMessageStatus status,
            @RequestParam(required = false) String inquiryType,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Contact messages loaded", contactService.listMessages(status, inquiryType, q, pageable)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("@perm.has(authentication, 'CONTACT_MANAGE')")
    @Operation(summary = "Update contact inquiry status (Admin)")
    public ResponseEntity<ApiResponse<ContactMessageDto>> updateStatus(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateContactStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Contact status updated", contactService.updateStatus(principal.getUserId(), id, request)));
    }
}
