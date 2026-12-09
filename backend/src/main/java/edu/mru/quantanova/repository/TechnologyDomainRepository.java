package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.TechnologyDomain;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TechnologyDomainRepository extends JpaRepository<TechnologyDomain, Long> {
    List<TechnologyDomain> findByActiveTrueOrderByDisplayOrderAsc();
    Optional<TechnologyDomain> findBySlug(String slug);
}
