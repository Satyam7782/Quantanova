package edu.mru.quantanova.entity;

import edu.mru.quantanova.entity.enums.ProjectStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "projects")
public class Project extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "domain_id", nullable = false)
    private TechnologyDomain domain;

    @Column(name = "title", nullable = false, length = 180)
    private String title;

    @Column(name = "summary", nullable = false, length = 400)
    private String summary;

    @Column(name = "details", nullable = false, columnDefinition = "TEXT")
    private String details;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 32)
    private ProjectStatus status = ProjectStatus.IN_PROGRESS;

    @Column(name = "lead_names", nullable = false, length = 250)
    private String leadNames;

    @Column(name = "tags", length = 300)
    private String tags;

    @Column(name = "repo_url", length = 500)
    private String repoUrl;

    @Column(name = "documentation_url", length = 500)
    private String documentationUrl;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "is_featured", nullable = false)
    private boolean featured = false;

    @Column(name = "is_published", nullable = false)
    private boolean published = true;

    public Long getId() { return id; }
    public TechnologyDomain getDomain() { return domain; }
    public void setDomain(TechnologyDomain domain) { this.domain = domain; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }
    public ProjectStatus getStatus() { return status; }
    public void setStatus(ProjectStatus status) { this.status = status; }
    public String getLeadNames() { return leadNames; }
    public void setLeadNames(String leadNames) { this.leadNames = leadNames; }
    public String getTags() { return tags; }
    public void setTags(String tags) { this.tags = tags; }
    public String getRepoUrl() { return repoUrl; }
    public void setRepoUrl(String repoUrl) { this.repoUrl = repoUrl; }
    public String getDocumentationUrl() { return documentationUrl; }
    public void setDocumentationUrl(String documentationUrl) { this.documentationUrl = documentationUrl; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
}
