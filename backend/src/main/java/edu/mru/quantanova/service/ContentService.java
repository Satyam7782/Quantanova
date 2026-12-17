package edu.mru.quantanova.service;

import edu.mru.quantanova.config.AfterCommitCacheInvalidator;
import edu.mru.quantanova.config.CacheConfig;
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
import edu.mru.quantanova.entity.enums.NotificationCategory;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import edu.mru.quantanova.exception.BusinessRuleException;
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
import edu.mru.quantanova.security.RolePermissions;
import edu.mru.quantanova.security.RolePermissions.Permission;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.Cacheable;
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
    private final StorageService storageService;
    private NotificationService notificationService;
    private AfterCommitCacheInvalidator cacheInvalidator;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Autowired(required = false)
    public void setCacheInvalidator(AfterCommitCacheInvalidator cacheInvalidator) {
        this.cacheInvalidator = cacheInvalidator;
    }

    private void evictCachesAfterCommit(String... cacheNames) {
        if (cacheInvalidator != null) {
            cacheInvalidator.evictAfterCommit(cacheNames);
        }
    }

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
            AuditService auditService,
            StorageService storageService) {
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
        this.storageService = storageService;
    }

    // --- Domains ---
    @Cacheable(cacheNames = CacheConfig.CACHE_DOMAINS, key = "'active'")
    @Transactional(readOnly = true)
    public List<TechnologyDomainDto> listDomains() {
        return domainRepository.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(mapper::toDomainDto)
                .toList();
    }

    // --- Projects ---
    @Cacheable(
            cacheNames = CacheConfig.CACHE_PUBLIC_PROJECTS,
            key = "{#domainSlug, #status, #pageable.pageNumber, #pageable.pageSize, #pageable.sort.toString()}",
            condition = "#publishedOnly && (#q == null || #q.isBlank())"
    )
    @Transactional(readOnly = true)
    public PagedResponse<ProjectDto> listProjects(
            boolean publishedOnly, String domainSlug, ProjectStatus status, String q, Pageable pageable) {
        Page<Project> page = projectRepository.searchProjects(
                publishedOnly,
                domainSlug != null ? domainSlug.trim() : null,
                status,
                q != null ? q.trim() : null,
                pageable);
        return PagedResponse.from(page.map(mapper::toProjectDto));
    }

    @Transactional(readOnly = true)
    public ProjectDto getProject(Long id, boolean includeUnpublished) {
        Project project = projectRepository.findByIdWithDomain(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        if (!project.isPublished() && !includeUnpublished) {
            throw new ResourceNotFoundException("Project not found");
        }
        return mapper.toProjectDto(project);
    }

    @Transactional
    public ProjectDto createProject(Long actorId, ProjectRequest request) {
        User actor = loadActor(actorId);
        TechnologyDomain domain = domainRepository.findById(request.domainId())
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        boolean isManager = RolePermissions.hasPermission(actor.getRole(), Permission.TECHNICAL_CONTENT_MANAGE);

        Project p = new Project();
        p.setDomain(domain);
        applyProjectFields(p, request);
        // Student/Member submissions enter as PROPOSED and unpublished until reviewed
        if (!isManager) {
            p.setStatus(ProjectStatus.PROPOSED);
            p.setFeatured(false);
            p.setPublished(false);
        } else {
            p.setPublished(request.published() == null || request.published());
        }
        Project saved = projectRepository.save(p);
        auditService.record(actor, "PROJECT_CREATED", "projects", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_PROJECTS);
        if (notificationService != null) {
            if (!isManager) {
                notificationService.notifyRolePermission(
                        Permission.TECHNICAL_CONTENT_MANAGE,
                        actorId,
                        NotificationCategory.APPLICATION,
                        "New Project Proposal Submitted",
                        actor.getFullName() + " submitted project proposal \"" + saved.getTitle() + "\" for review.",
                        "/admin/projects",
                        "project",
                        saved.getId());
            } else if (saved.isPublished()) {
                notificationService.notifyAllActiveUsers(
                        actorId,
                        NotificationCategory.ANNOUNCEMENT,
                        "New Club Project: " + saved.getTitle(),
                        saved.getSummary(),
                        "/projects",
                        "project",
                        saved.getId());
            }
        }
        return mapper.toProjectDto(saved);
    }

    @Transactional
    public ProjectDto updateProject(Long actorId, Long projectId, ProjectRequest request) {
        User actor = loadActor(actorId);
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        TechnologyDomain domain = domainRepository.findById(request.domainId())
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        p.setDomain(domain);
        applyProjectFields(p, request);
        if (request.published() != null) {
            p.setPublished(request.published());
        }
        Project saved = projectRepository.save(p);
        auditService.record(actor, "PROJECT_UPDATED", "projects", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_PROJECTS);
        return mapper.toProjectDto(saved);
    }

    @Transactional
    public ProjectDto setProjectPublished(Long actorId, Long projectId, boolean published) {
        User actor = loadActor(actorId);
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        p.setPublished(published);
        if (published && p.getStatus() == ProjectStatus.PROPOSED) {
            p.setStatus(ProjectStatus.PUBLISHED);
        }
        Project saved = projectRepository.save(p);
        auditService.record(actor, published ? "PROJECT_PUBLISHED" : "PROJECT_UNPUBLISHED",
                "projects", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_PROJECTS);
        if (notificationService != null && published) {
            notificationService.notifyAllActiveUsers(
                    actorId,
                    NotificationCategory.ANNOUNCEMENT,
                    "Project Published: " + saved.getTitle(),
                    saved.getSummary(),
                    "/projects",
                    "project",
                    saved.getId());
        }
        return mapper.toProjectDto(saved);
    }

    @Transactional
    public void deleteProject(Long actorId, Long projectId) {
        User actor = loadActor(actorId);
        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
        storageService.deleteIfStoredLocally(p.getImageUrl());
        projectRepository.delete(p);
        auditService.record(actor, "PROJECT_DELETED", "projects", projectId.toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_PROJECTS);
    }

    private static void applyProjectFields(Project p, ProjectRequest request) {
        p.setTitle(request.title().trim());
        p.setSummary(request.summary().trim());
        p.setDetails(request.details().trim());
        p.setStatus(request.status() != null ? request.status() : ProjectStatus.IN_PROGRESS);
        p.setLeadNames(request.leadNames().trim());
        p.setTags(request.tags() != null ? request.tags().trim() : null);
        p.setRepoUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.repoUrl(), "Repository URL"));
        p.setDocumentationUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.documentationUrl(), "Documentation URL"));
        p.setImageUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.imageUrl(), "Project image URL"));
        p.setFeatured(request.featured());
    }

    // --- Committee ---
    public static final List<String> ALLOWED_COMMITTEE_DESIGNATIONS = List.of(
            "President",
            "Vice President",
            "Secretary",
            "Joint Secretary",
            "Treasurer",
            "Technical Lead",
            "Domain Lead",
            "Event Coordinator",
            "Research Lead",
            "Media & Design Lead",
            "Marketing & Outreach Lead",
            "Member"
    );

    public static final List<String> ALLOWED_COMMITTEE_DOMAIN_FOCUS = List.of(
            "Quantum Computing",
            "Artificial Intelligence",
            "Machine Learning",
            "Robotics & Automation",
            "Cybersecurity",
            "Cloud Computing",
            "Internet of Things (IoT)",
            "Blockchain",
            "Emerging Technologies",
            "Research & Innovation",
            "General"
    );

    @Cacheable(cacheNames = CacheConfig.CACHE_COMMITTEE, key = "#includeInactive")
    @Transactional(readOnly = true)
    public List<CommitteeMemberDto> listCommittee(boolean includeInactive) {
        List<CommitteeMember> list = includeInactive
                ? committeeRepository.findAll()
                : committeeRepository.findByActiveTrueOrderByDisplayOrderAsc();
        return list.stream().map(mapper::toCommitteeDto).toList();
    }

    @Transactional
    public CommitteeMemberDto createCommitteeMember(Long actorId, CommitteeRequest request) {
        User actor = loadActor(actorId);
        CommitteeMember cm = new CommitteeMember();
        applyCommitteeFields(cm, request, null, null);
        CommitteeMember saved = committeeRepository.save(cm);
        auditService.record(actor, "COMMITTEE_CREATED", "committee_members", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_COMMITTEE);
        return mapper.toCommitteeDto(saved);
    }

    @Transactional
    public CommitteeMemberDto updateCommitteeMember(Long actorId, Long id, CommitteeRequest request) {
        User actor = loadActor(actorId);
        CommitteeMember cm = committeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Committee member not found"));
        applyCommitteeFields(cm, request, cm.getDesignation(), cm.getDomainFocus());
        CommitteeMember saved = committeeRepository.save(cm);
        auditService.record(actor, "COMMITTEE_UPDATED", "committee_members", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_COMMITTEE);
        return mapper.toCommitteeDto(saved);
    }

    @Transactional
    public void deleteCommitteeMember(Long actorId, Long id) {
        User actor = loadActor(actorId);
        CommitteeMember cm = committeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Committee member not found"));
        storageService.deleteIfStoredLocally(cm.getPhotoUrl());
        committeeRepository.delete(cm);
        auditService.record(actor, "COMMITTEE_DELETED", "committee_members", id.toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_COMMITTEE);
    }

    private void applyCommitteeFields(
            CommitteeMember cm,
            CommitteeRequest request,
            String existingDesignation,
            String existingDomainFocus) {
        if (request.userId() != null) {
            cm.setUser(userRepository.findById(request.userId())
                    .orElseThrow(() -> new ResourceNotFoundException("Linked user not found")));
        } else {
            cm.setUser(null);
        }
        cm.setFullName(request.fullName().trim());
        cm.setDesignation(resolveAllowedValue(
                request.designation(),
                existingDesignation,
                ALLOWED_COMMITTEE_DESIGNATIONS,
                "INVALID_COMMITTEE_DESIGNATION",
                "Designation must be one of the approved committee designations"));
        cm.setDomainFocus(resolveAllowedValue(
                request.domainFocus(),
                existingDomainFocus,
                ALLOWED_COMMITTEE_DOMAIN_FOCUS,
                "INVALID_COMMITTEE_DOMAIN_FOCUS",
                "Domain focus must be one of the approved domain options"));
        cm.setDepartment(request.department());
        cm.setBiography(request.biography());
        cm.setTermYear(request.termYear());
        cm.setPhotoUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.photoUrl(), "Committee photo URL"));
        cm.setLinkedinUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.linkedinUrl(), "LinkedIn URL"));
        cm.setDisplayOrder(request.displayOrder());
        cm.setActive(request.active());
    }

    private static String resolveAllowedValue(
            String requestedValue,
            String existingValue,
            List<String> allowedValues,
            String errorCode,
            String errorMessage) {
        String clean = requestedValue != null ? requestedValue.trim() : "";
        for (String allowed : allowedValues) {
            if (allowed.equalsIgnoreCase(clean)) {
                return allowed;
            }
        }
        // Preserve legacy values on existing records during edits unless changed to an invalid new value.
        if (existingValue != null && !existingValue.isBlank() && existingValue.trim().equalsIgnoreCase(clean)) {
            return existingValue.trim();
        }
        throw new BusinessRuleException(errorCode, errorMessage);
    }

    // --- Achievements ---
    @Cacheable(
            cacheNames = CacheConfig.CACHE_PUBLIC_ACHIEVEMENTS,
            key = "{#category, #pageable.pageNumber, #pageable.pageSize, #pageable.sort.toString()}",
            condition = "#publishedOnly && (#q == null || #q.isBlank())"
    )
    @Transactional(readOnly = true)
    public PagedResponse<AchievementDto> listAchievements(
            boolean publishedOnly, String category, String q, Pageable pageable) {
        Page<Achievement> page = achievementRepository.searchAchievements(
                publishedOnly,
                category != null ? category.trim() : null,
                q != null ? q.trim() : null,
                pageable);
        return PagedResponse.from(page.map(mapper::toAchievementDto));
    }

    @Transactional
    public AchievementDto createAchievement(Long actorId, AchievementRequest request) {
        User actor = loadActor(actorId);
        Achievement a = new Achievement();
        applyAchievementFields(a, request);
        a.setPublished(request.published() == null || request.published());
        Achievement saved = achievementRepository.save(a);
        auditService.record(actor, "ACHIEVEMENT_CREATED", "achievements", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_ACHIEVEMENTS);
        return mapper.toAchievementDto(saved);
    }

    @Transactional
    public AchievementDto updateAchievement(Long actorId, Long id, AchievementRequest request) {
        User actor = loadActor(actorId);
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        applyAchievementFields(a, request);
        if (request.published() != null) {
            a.setPublished(request.published());
        }
        Achievement saved = achievementRepository.save(a);
        auditService.record(actor, "ACHIEVEMENT_UPDATED", "achievements", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_ACHIEVEMENTS);
        return mapper.toAchievementDto(saved);
    }

    @Transactional
    public AchievementDto setAchievementPublished(Long actorId, Long id, boolean published) {
        User actor = loadActor(actorId);
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        a.setPublished(published);
        Achievement saved = achievementRepository.save(a);
        auditService.record(actor, published ? "ACHIEVEMENT_PUBLISHED" : "ACHIEVEMENT_UNPUBLISHED",
                "achievements", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_ACHIEVEMENTS);
        return mapper.toAchievementDto(saved);
    }

    @Transactional
    public void deleteAchievement(Long actorId, Long id) {
        User actor = loadActor(actorId);
        if (!achievementRepository.existsById(id)) {
            throw new ResourceNotFoundException("Achievement not found");
        }
        achievementRepository.deleteById(id);
        auditService.record(actor, "ACHIEVEMENT_DELETED", "achievements", id.toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_ACHIEVEMENTS);
    }

    private static void applyAchievementFields(Achievement a, AchievementRequest request) {
        a.setTitle(request.title().trim());
        a.setCategory(request.category().trim());
        a.setDescription(request.description().trim());
        a.setAchievedDate(request.achievedDate());
        a.setRecipients(request.recipients().trim());
        a.setProofUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.proofUrl(), "Achievement proof URL"));
    }

    // --- Announcements ---
    @Cacheable(cacheNames = CacheConfig.CACHE_ANNOUNCEMENTS, key = "'active'")
    @Transactional(readOnly = true)
    public List<AnnouncementDto> listActiveAnnouncements() {
        return announcementRepository.findActivePublished(Instant.now()).stream()
                .map(mapper::toAnnouncementDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AnnouncementDto> listAllAnnouncements() {
        return announcementRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(mapper::toAnnouncementDto)
                .toList();
    }

    @Transactional
    public AnnouncementDto createAnnouncement(Long actorId, AnnouncementRequest request) {
        User actor = loadActor(actorId);
        Announcement a = new Announcement();
        a.setTitle(request.title().trim());
        a.setContent(request.content().trim());
        a.setPriority(request.priority() != null ? request.priority() : AnnouncementPriority.NORMAL);
        a.setPublished(request.published());
        a.setArchived(Boolean.TRUE.equals(request.archived()));
        a.setExpiresAt(request.expiresAt());
        a.setCreatedBy(actor);
        Announcement saved = announcementRepository.save(a);
        auditService.record(actor, "ANNOUNCEMENT_CREATED", "announcements", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_ANNOUNCEMENTS);
        if (notificationService != null && saved.isPublished() && !saved.isArchived()) {
            notificationService.notifyAllActiveUsers(
                    actorId,
                    NotificationCategory.ANNOUNCEMENT,
                    saved.getTitle(),
                    saved.getContent(),
                    "/portal",
                    "announcement",
                    saved.getId());
        }
        return mapper.toAnnouncementDto(saved);
    }

    @Transactional
    public AnnouncementDto updateAnnouncement(Long actorId, Long id, AnnouncementRequest request) {
        User actor = loadActor(actorId);
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found"));
        a.setTitle(request.title().trim());
        a.setContent(request.content().trim());
        a.setPriority(request.priority() != null ? request.priority() : AnnouncementPriority.NORMAL);
        a.setPublished(request.published());
        if (request.archived() != null) {
            a.setArchived(request.archived());
        }
        a.setExpiresAt(request.expiresAt());
        Announcement saved = announcementRepository.save(a);
        auditService.record(actor, "ANNOUNCEMENT_UPDATED", "announcements", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_ANNOUNCEMENTS);
        return mapper.toAnnouncementDto(saved);
    }

    @Transactional
    public AnnouncementDto setAnnouncementState(Long actorId, Long id, Boolean published, Boolean archived) {
        User actor = loadActor(actorId);
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found"));
        boolean wasPublished = a.isPublished() && !a.isArchived();
        if (published != null) a.setPublished(published);
        if (archived != null) {
            a.setArchived(archived);
            if (archived) a.setPublished(false);
        }
        Announcement saved = announcementRepository.save(a);
        auditService.record(actor, "ANNOUNCEMENT_STATE_UPDATED", "announcements", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_ANNOUNCEMENTS);
        if (notificationService != null && !wasPublished && saved.isPublished() && !saved.isArchived()) {
            notificationService.notifyAllActiveUsers(
                    actorId,
                    NotificationCategory.ANNOUNCEMENT,
                    saved.getTitle(),
                    saved.getContent(),
                    "/portal",
                    "announcement",
                    saved.getId());
        }
        return mapper.toAnnouncementDto(saved);
    }

    @Transactional
    public void deleteAnnouncement(Long actorId, Long id) {
        User actor = loadActor(actorId);
        if (!announcementRepository.existsById(id)) {
            throw new ResourceNotFoundException("Announcement not found");
        }
        announcementRepository.deleteById(id);
        auditService.record(actor, "ANNOUNCEMENT_DELETED", "announcements", id.toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_ANNOUNCEMENTS);
    }

    // --- Gallery ---
    @Cacheable(
            cacheNames = CacheConfig.CACHE_PUBLIC_GALLERY,
            key = "{#category, #albumName, #mediaType, #pageable.pageNumber, #pageable.pageSize, #pageable.sort.toString()}"
    )
    @Transactional(readOnly = true)
    public PagedResponse<GalleryItemDto> listGallery(String category, String albumName, String mediaType, Pageable pageable) {
        Page<GalleryItem> page = galleryRepository.searchGallery(
                category != null ? category.trim() : null,
                albumName != null ? albumName.trim() : null,
                mediaType != null ? mediaType.trim() : null,
                pageable);
        return PagedResponse.from(page.map(mapper::toGalleryDto));
    }

    public static final List<String> ALLOWED_GALLERY_CATEGORIES = List.of(
            "Events",
            "Workshops",
            "Seminars",
            "Hackathons",
            "Competitions",
            "Club Activities",
            "Achievements",
            "Other"
    );

    @Transactional
    public GalleryItemDto createGalleryItem(Long actorId, GalleryRequest request) {
        User actor = loadActor(actorId);
        GalleryItem item = new GalleryItem();
        applyGalleryFields(item, request, null);
        GalleryItem saved = galleryRepository.save(item);
        auditService.record(actor, "GALLERY_CREATED", "gallery", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_GALLERY);
        if (notificationService != null) {
            notificationService.notifyAllActiveUsers(
                    actorId,
                    NotificationCategory.ANNOUNCEMENT,
                    "New Gallery Highlight: " + saved.getTitle(),
                    "New media added under " + saved.getCategory() + ".",
                    "/gallery",
                    "gallery",
                    saved.getId());
        }
        return mapper.toGalleryDto(saved);
    }

    @Transactional
    public GalleryItemDto updateGalleryItem(Long actorId, Long id, GalleryRequest request) {
        User actor = loadActor(actorId);
        GalleryItem item = galleryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Gallery item not found"));
        applyGalleryFields(item, request, item.getCategory());
        GalleryItem saved = galleryRepository.save(item);
        auditService.record(actor, "GALLERY_UPDATED", "gallery", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_GALLERY);
        return mapper.toGalleryDto(saved);
    }

    @Transactional
    public void deleteGalleryItem(Long actorId, Long id) {
        User actor = loadActor(actorId);
        GalleryItem item = galleryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Gallery item not found"));
        storageService.deleteIfStoredLocally(item.getImageUrl());
        storageService.deleteIfStoredLocally(item.getFilePath());
        galleryRepository.delete(item);
        auditService.record(actor, "GALLERY_DELETED", "gallery", id.toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_GALLERY);
    }

    private void applyGalleryFields(GalleryItem item, GalleryRequest request, String existingCategory) {
        item.setTitle(request.title().trim());
        item.setCategory(resolveValidatedGalleryCategory(request.category(), existingCategory));
        String mt = request.mediaType() != null && !request.mediaType().isBlank()
                ? request.mediaType().trim().toUpperCase()
                : "IMAGE";
        item.setMediaType(mt);
        item.setAlbumName(request.albumName());
        item.setImageUrl(SafeUrlValidator.validateRequiredUrlOrPath(request.imageUrl(), "Gallery image URL"));
        item.setFilePath(SafeUrlValidator.validateOptionalUrlOrPath(request.filePath(), "Gallery file path"));
        item.setCaption(request.caption());
        if (request.eventId() != null) {
            Event evt = eventRepository.findById(request.eventId())
                    .orElseThrow(() -> new ResourceNotFoundException("Event not found"));
            item.setEvent(evt);
        } else {
            item.setEvent(null);
        }
    }

    private static String resolveValidatedGalleryCategory(String requestedCategory, String existingCategory) {
        String clean = requestedCategory != null ? requestedCategory.trim() : "";
        for (String allowed : ALLOWED_GALLERY_CATEGORIES) {
            if (allowed.equalsIgnoreCase(clean)) {
                return allowed;
            }
        }
        // Preserve legacy category values on existing records during edits unless changed to an invalid new value.
        if (existingCategory != null && !existingCategory.isBlank() && existingCategory.trim().equalsIgnoreCase(clean)) {
            return existingCategory.trim();
        }
        throw new BusinessRuleException(
                "INVALID_GALLERY_CATEGORY",
                "Category must be one of the approved gallery categories");
    }

    // --- Resources ---
    @Cacheable(
            cacheNames = CacheConfig.CACHE_PUBLIC_RESOURCES,
            key = "{#domainSlug, #includeMembersOnly, #pageable.pageNumber, #pageable.pageSize, #pageable.sort.toString()}",
            condition = "#publishedOnly && (#q == null || #q.isBlank())"
    )
    @Transactional(readOnly = true)
    public PagedResponse<ResourceDto> listResources(
            boolean publishedOnly, String domainSlug, boolean includeMembersOnly, String q, Pageable pageable) {
        Page<LearningResource> page = resourceRepository.searchResources(
                publishedOnly,
                includeMembersOnly,
                domainSlug != null ? domainSlug.trim() : null,
                q != null ? q.trim() : null,
                pageable);
        return PagedResponse.from(page.map(mapper::toResourceDto));
    }

    @Transactional
    public ResourceDto createResource(Long actorId, ResourceRequest request) {
        User actor = loadActor(actorId);
        TechnologyDomain domain = domainRepository.findById(request.domainId())
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        LearningResource r = new LearningResource();
        r.setDomain(domain);
        applyResourceFields(r, request);
        r.setPublished(request.published() == null || request.published());
        LearningResource saved = resourceRepository.save(r);
        auditService.record(actor, "RESOURCE_CREATED", "resources", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_RESOURCES);
        return mapper.toResourceDto(saved);
    }

    @Transactional
    public ResourceDto updateResource(Long actorId, Long id, ResourceRequest request) {
        User actor = loadActor(actorId);
        LearningResource r = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found"));
        TechnologyDomain domain = domainRepository.findById(request.domainId())
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        r.setDomain(domain);
        applyResourceFields(r, request);
        if (request.published() != null) {
            r.setPublished(request.published());
        }
        LearningResource saved = resourceRepository.save(r);
        auditService.record(actor, "RESOURCE_UPDATED", "resources", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_RESOURCES);
        return mapper.toResourceDto(saved);
    }

    @Transactional
    public ResourceDto setResourcePublished(Long actorId, Long id, boolean published) {
        User actor = loadActor(actorId);
        LearningResource r = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found"));
        r.setPublished(published);
        LearningResource saved = resourceRepository.save(r);
        auditService.record(actor, published ? "RESOURCE_PUBLISHED" : "RESOURCE_UNPUBLISHED",
                "resources", saved.getId().toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_RESOURCES);
        return mapper.toResourceDto(saved);
    }

    @Transactional
    public void deleteResource(Long actorId, Long id) {
        User actor = loadActor(actorId);
        LearningResource r = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found"));
        storageService.deleteIfStoredLocally(r.getFilePath());
        resourceRepository.delete(r);
        auditService.record(actor, "RESOURCE_DELETED", "resources", id.toString(), null);
        evictCachesAfterCommit(CacheConfig.CACHE_PUBLIC_RESOURCES);
    }

    private static void applyResourceFields(LearningResource r, ResourceRequest request) {
        r.setTitle(request.title().trim());
        r.setResourceType(request.resourceType());
        r.setDifficultyLevel(request.difficultyLevel());
        r.setDescription(request.description().trim());
        r.setResourceUrl(SafeUrlValidator.validateOptionalUrlOrPath(request.resourceUrl(), "Resource URL"));
        r.setFilePath(SafeUrlValidator.validateOptionalUrlOrPath(request.filePath(), "Resource file path"));
        r.setMembersOnly(request.membersOnly());
    }

    private User loadActor(Long actorId) {
        return userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
    }
}
