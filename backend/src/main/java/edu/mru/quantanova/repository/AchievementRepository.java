package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Achievement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
    Page<Achievement> findByCategoryIgnoreCase(String category, Pageable pageable);
}
