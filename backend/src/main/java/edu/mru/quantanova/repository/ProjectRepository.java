package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Project;
import edu.mru.quantanova.entity.enums.ProjectStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    Page<Project> findByDomainSlug(String slug, Pageable pageable);
    Page<Project> findByStatus(ProjectStatus status, Pageable pageable);
    Page<Project> findByFeaturedTrue(Pageable pageable);
}
