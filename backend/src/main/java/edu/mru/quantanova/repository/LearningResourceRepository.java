package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.LearningResource;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LearningResourceRepository extends JpaRepository<LearningResource, Long> {
    List<LearningResource> findByFilePath(String filePath);
    Page<LearningResource> findByMembersOnlyFalse(Pageable pageable);
    Page<LearningResource> findByDomainSlugAndMembersOnlyFalse(String slug, Pageable pageable);
    Page<LearningResource> findByDomainSlug(String slug, Pageable pageable);

    @Query(value = """
            SELECT r FROM LearningResource r JOIN FETCH r.domain d
            WHERE (:publishedOnly = false OR r.published = true)
              AND (:includeMembersOnly = true OR r.membersOnly = false)
              AND (:domainSlug IS NULL OR :domainSlug = '' OR d.slug = :domainSlug)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(r.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(r.description) LIKE LOWER(CONCAT('%', :q, '%')))
            """,
            countQuery = """
            SELECT COUNT(r) FROM LearningResource r JOIN r.domain d
            WHERE (:publishedOnly = false OR r.published = true)
              AND (:includeMembersOnly = true OR r.membersOnly = false)
              AND (:domainSlug IS NULL OR :domainSlug = '' OR d.slug = :domainSlug)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(r.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(r.description) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<LearningResource> searchResources(
            @Param("publishedOnly") boolean publishedOnly,
            @Param("includeMembersOnly") boolean includeMembersOnly,
            @Param("domainSlug") String domainSlug,
            @Param("q") String q,
            Pageable pageable);
}
