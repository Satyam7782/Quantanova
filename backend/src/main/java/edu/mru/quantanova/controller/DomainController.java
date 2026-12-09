package edu.mru.quantanova.controller;

import edu.mru.quantanova.dto.ApiResponse;
import edu.mru.quantanova.dto.content.ContentDtos.TechnologyDomainDto;
import edu.mru.quantanova.service.ContentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/domains")
@Tag(name = "Technology Domains", description = "Club technology and research domains")
public class DomainController {

    private final ContentService contentService;

    public DomainController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping
    @Operation(summary = "List active technology domains")
    public ResponseEntity<ApiResponse<List<TechnologyDomainDto>>> list() {
        return ResponseEntity.ok(ApiResponse.ok("Domains loaded", contentService.listDomains()));
    }
}
