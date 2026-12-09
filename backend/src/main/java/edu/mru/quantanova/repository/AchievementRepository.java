package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Achievement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
    Page<Achievement> findByCategoryIgnoreCase(String category, Pageable pageable);

    @Query("""
            SELECT a FROM Achievement a
            WHERE (:publishedOnly = false OR a.published = true)
              AND (:category IS NULL OR :category = '' OR LOWER(a.category) = LOWER(:category))
              AND (:q IS NULL OR :q = ''
                   OR LOWER(a.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.recipients) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Achievement> searchAchievements(
            @Param("publishedOnly") boolean publishedOnly,
            @Param("category") String category,
            @Param("q") String q,
            Pageable pageable);
}
