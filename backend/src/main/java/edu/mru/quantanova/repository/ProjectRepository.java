package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Project;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    Page<Project> findByDomainSlug(String slug, Pageable pageable);
    Page<Project> findByStatus(ProjectStatus status, Pageable pageable);
    Page<Project> findByFeaturedTrue(Pageable pageable);
    long countByPublishedTrue();

    @Query("SELECT p FROM Project p JOIN FETCH p.domain d WHERE p.id = :id")
    Optional<Project> findByIdWithDomain(@Param("id") Long id);

    @Query(value = """
            SELECT p FROM Project p JOIN FETCH p.domain d
            WHERE (:publishedOnly = false OR p.published = true)
              AND (:domainSlug IS NULL OR :domainSlug = '' OR d.slug = :domainSlug)
              AND (:status IS NULL OR p.status = :status)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(p.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(p.tags, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.leadNames) LIKE LOWER(CONCAT('%', :q, '%')))
            """,
            countQuery = """
            SELECT COUNT(p) FROM Project p JOIN p.domain d
            WHERE (:publishedOnly = false OR p.published = true)
              AND (:domainSlug IS NULL OR :domainSlug = '' OR d.slug = :domainSlug)
              AND (:status IS NULL OR p.status = :status)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(p.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(p.tags, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.leadNames) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Project> searchProjects(
            @Param("publishedOnly") boolean publishedOnly,
            @Param("domainSlug") String domainSlug,
            @Param("status") ProjectStatus status,
            @Param("q") String q,
            Pageable pageable);
}
