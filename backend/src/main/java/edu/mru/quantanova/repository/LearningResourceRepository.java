package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.LearningResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LearningResourceRepository extends JpaRepository<LearningResource, Long> {
    Page<LearningResource> findByMembersOnlyFalse(Pageable pageable);
    Page<LearningResource> findByDomainSlugAndMembersOnlyFalse(String slug, Pageable pageable);
    Page<LearningResource> findByDomainSlug(String slug, Pageable pageable);
}
