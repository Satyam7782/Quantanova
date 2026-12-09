package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.AchievementDto;
import edu.mru.quantanova.dto.content.ContentDtos.AchievementRequest;
import edu.mru.quantanova.dto.content.ContentDtos.AnnouncementDto;
import edu.mru.quantanova.dto.content.ContentDtos.AnnouncementRequest;
import edu.mru.quantanova.dto.content.ContentDtos.CommitteeMemberDto;
import edu.mru.quantanova.dto.content.ContentDtos.CommitteeRequest;
import edu.mru.quantanova.dto.content.ContentDtos.GalleryItemDto;
import edu.mru.quantanova.dto.content.ContentDtos.GalleryRequest;
import edu.mru.quantanova.dto.content.ContentDtos.ProjectDto;
import edu.mru.quantanova.dto.content.ContentDtos.ProjectRequest;
import edu.mru.quantanova.dto.content.ContentDtos.ResourceDto;
import edu.mru.quantanova.dto.content.ContentDtos.ResourceRequest;
import edu.mru.quantanova.dto.content.ContentDtos.TechnologyDomainDto;
import edu.mru.quantanova.entity.Achievement;
import edu.mru.quantanova.entity.Announcement;
import edu.mru.quantanova.entity.CommitteeMember;
import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.GalleryItem;
import edu.mru.quantanova.entity.LearningResource;
import edu.mru.quantanova.entity.Project;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.AnnouncementPriority;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.AchievementRepository;
import edu.mru.quantanova.repository.AnnouncementRepository;
import edu.mru.quantanova.repository.CommitteeMemberRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.GalleryItemRepository;
import edu.mru.quantanova.repository.LearningResourceRepository;
import edu.mru.quantanova.repository.ProjectRepository;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContentService {

    private final TechnologyDomainRepository domainRepository;
    private final ProjectRepository projectRepository;
    private final CommitteeMemberRepository committeeRepository;
    private final AchievementRepository achievementRepository;
    private final AnnouncementRepository announcementRepository;
    private final GalleryItemRepository galleryRepository;
    private final LearningResourceRepository resourceRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final DomainMapper mapper;
    private final AuditService auditService;

    public ContentService(
            TechnologyDomainRepository domainRepository,
            ProjectRepository projectRepository,
            CommitteeMemberRepository committeeRepository,
            AchievementRepository achievementRepository,
            AnnouncementRepository announcementRepository,
            GalleryItemRepository galleryRepository,
            LearningResourceRepository resourceRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            DomainMapper mapper,
            AuditService auditService) {
        this.domainRepository = domainRepository;
        this.projectRepository = projectRepository;
        this.committeeRepository = committeeRepository;
        this.achievementRepository = achievementRepository;
        this.announcementRepository = announcementRepository;
        this.galleryRepository = galleryRepository;
        this.resourceRepository = resourceRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    // --- Domains ---
    @Transactional(readOnly = true)
    public List<TechnologyDomainDto> listDomains() {
        return domainRepository.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(mapper::toDomainDto)
                .toList();
    }

    // --- Projects ---
    @Transactional(readOnly = true)
    public PagedResponse<ProjectDto> listProjects(String domainSlug, ProjectStatus status, Pageable pageable) {
        Page<Project> page;
        if (domainSlug != null && !domainSlug.isBlank()) {
            page = projectRepository.findByDomainSlug(domainSlug, pageable);
        } else if (status != null) {
            page = projectRepository.findByStatus(status, pageable);
        } else {
            page = projectRepository.findAll(pageable);
        }
        return PagedResponse.from(page.map(mapper::toProjectDto));
    }

    @Transactional(readOnly = true)
    public ProjectDto getProject(Long id) {
        return projectRepository.findById(id)
                .map(mapper::toProjectDto)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    @Transactional
    public ProjectDto createProject(Long actorId, ProjectRequest request) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        TechnologyDomain domain = domainRepository.findById(request.domainId())
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        Project p = new Project();
        p.setDomain(domain);
        p.setTitle(request.title().trim());
        p.setSummary(request.summary().trim());
        p.setDetails(request.details().trim());
        p.setStatus(request.status() != null ? request.status() : ProjectStatus.IN_PROGRESS);
        p.setLeadNames(request.leadNames().trim());
        p.setRepoUrl(request.repoUrl());
        p.setImageUrl(request.imageUrl());
        p.setFeatured(request.featured());
        Project saved = projectRepository.save(p);
        auditService.record(actor, "PROJECT_CREATED", "projects", saved.getId().toString(), null);
        return mapper.toProjectDto(saved);
    }

    @Transactional
    public void deleteProject(Long actorId, Long projectId) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        if (!projectRepository.existsById(projectId)) {
            throw new ResourceNotFoundException("Project not found");
        }
        projectRepository.deleteById(projectId);
        auditService.record(actor, "PROJECT_DELETED", "projects", projectId.toString(), null);
    }

    // --- Committee ---
    @Transactional(readOnly = true)
    public List<CommitteeMemberDto> listCommittee(boolean includeInactive) {
        List<CommitteeMember> list = includeInactive
                ? committeeRepository.findAll()
                : committeeRepository.findByActiveTrueOrderByDisplayOrderAsc();
        return list.stream().map(mapper::toCommitteeDto).toList();
    }

    @Transactional
    public CommitteeMemberDto createCommitteeMember(Long actorId, CommitteeRequest request) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        CommitteeMember cm = new CommitteeMember();
        if (request.userId() != null) {
            cm.setUser(userRepository.findById(request.userId())
                    .orElseThrow(() -> new ResourceNotFoundException("Linked user not found")));
        }
        cm.setFullName(request.fullName().trim());
        cm.setDesignation(request.designation().trim());
        cm.setDomainFocus(request.domainFocus());
        cm.setDepartment(request.department());
        cm.setPhotoUrl(request.photoUrl());
        cm.setLinkedinUrl(request.linkedinUrl());
        cm.setDisplayOrder(request.displayOrder());
        cm.setActive(request.active());
        CommitteeMember saved = committeeRepository.save(cm);
        auditService.record(actor, "COMMITTEE_CREATED", "committee_members", saved.getId().toString(), null);
        return mapper.toCommitteeDto(saved);
    }

    // --- Achievements ---
    @Transactional(readOnly = true)
    public PagedResponse<AchievementDto> listAchievements(String category, Pageable pageable) {
        Page<Achievement> page = (category != null && !category.isBlank())
                ? achievementRepository.findByCategoryIgnoreCase(category, pageable)
                : achievementRepository.findAll(pageable);
        return PagedResponse.from(page.map(mapper::toAchievementDto));
    }

    @Transactional
    public AchievementDto createAchievement(Long actorId, AchievementRequest request) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Achievement a = new Achievement();
        a.setTitle(request.title().trim());
        a.setCategory(request.category().trim());
        a.setDescription(request.description().trim());
        a.setAchievedDate(request.achievedDate());
        a.setRecipients(request.recipients().trim());
        a.setProofUrl(request.proofUrl());
        Achievement saved = achievementRepository.save(a);
        auditService.record(actor, "ACHIEVEMENT_CREATED", "achievements", saved.getId().toString(), null);
        return mapper.toAchievementDto(saved);
    }

    // --- Announcements ---
    @Transactional(readOnly = true)
    public List<AnnouncementDto> listActiveAnnouncements() {
        return announcementRepository.findActivePublished(Instant.now()).stream()
                .map(mapper::toAnnouncementDto)
                .toList();
    }

    @Transactional
    public AnnouncementDto createAnnouncement(Long actorId, AnnouncementRequest request) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        Announcement a = new Announcement();
        a.setTitle(request.title().trim());
        a.setContent(request.content().trim());
        a.setPriority(request.priority() != null ? request.priority() : AnnouncementPriority.NORMAL);
        a.setPublished(request.published());
        a.setExpiresAt(request.expiresAt());
        a.setCreatedBy(actor);
        Announcement saved = announcementRepository.save(a);
        auditService.record(actor, "ANNOUNCEMENT_CREATED", "announcements", saved.getId().toString(), null);
        return mapper.toAnnouncementDto(saved);
    }

    // --- Gallery ---
    @Transactional(readOnly = true)
    public PagedResponse<GalleryItemDto> listGallery(String category, Pageable pageable) {
        Page<GalleryItem> page = (category != null && !category.isBlank())
                ? galleryRepository.findByCategoryIgnoreCase(category, pageable)
                : galleryRepository.findAll(pageable);
        return PagedResponse.from(page.map(mapper::toGalleryDto));
    }

    @Transactional
    public GalleryItemDto createGalleryItem(Long actorId, GalleryRequest request) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        GalleryItem item = new GalleryItem();
        item.setTitle(request.title().trim());
        item.setCategory(request.category().trim());
        item.setImageUrl(request.imageUrl().trim());
        item.setCaption(request.caption());
        if (request.eventId() != null) {
            Event evt = eventRepository.findById(request.eventId())
                    .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
            item.setEvent(evt);
        }
        GalleryItem saved = galleryRepository.save(item);
        auditService.record(actor, "GALLERY_CREATED", "gallery", saved.getId().toString(), null);
        return mapper.toGalleryDto(saved);
    }

    // --- Resources ---
    @Transactional(readOnly = true)
    public PagedResponse<ResourceDto> listResources(String domainSlug, boolean includeMembersOnly, Pageable pageable) {
        Page<LearningResource> page;
        if (domainSlug != null && !domainSlug.isBlank()) {
            page = includeMembersOnly
                    ? resourceRepository.findByDomainSlug(domainSlug, pageable)
                    : resourceRepository.findByDomainSlugAndMembersOnlyFalse(domainSlug, pageable);
        } else {
            page = includeMembersOnly
                    ? resourceRepository.findAll(pageable)
                    : resourceRepository.findByMembersOnlyFalse(pageable);
        }
        return PagedResponse.from(page.map(mapper::toResourceDto));
    }

    @Transactional
    public ResourceDto createResource(Long actorId, ResourceRequest request) {
        User actor = userRepository.findById(actorId).orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        TechnologyDomain domain = domainRepository.findById(request.domainId())
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        LearningResource r = new LearningResource();
        r.setDomain(domain);
        r.setTitle(request.title().trim());
        r.setResourceType(request.resourceType());
        r.setDifficultyLevel(request.difficultyLevel());
        r.setDescription(request.description().trim());
        r.setResourceUrl(request.resourceUrl());
        r.setFilePath(request.filePath());
        r.setMembersOnly(request.membersOnly());
        LearningResource saved = resourceRepository.save(r);
        auditService.record(actor, "RESOURCE_CREATED", "resources", saved.getId().toString(), null);
        return mapper.toResourceDto(saved);
    }
}
