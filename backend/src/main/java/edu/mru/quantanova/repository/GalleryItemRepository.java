package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.GalleryItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GalleryItemRepository extends JpaRepository<GalleryItem, Long> {
    Page<GalleryItem> findByCategoryIgnoreCase(String category, Pageable pageable);

    @Query(value = """
            SELECT g FROM GalleryItem g LEFT JOIN FETCH g.event e
            WHERE (:category IS NULL OR :category = '' OR LOWER(g.category) = LOWER(:category))
              AND (:albumName IS NULL OR :albumName = '' OR LOWER(COALESCE(g.albumName, '')) = LOWER(:albumName))
              AND (:mediaType IS NULL OR :mediaType = '' OR UPPER(g.mediaType) = UPPER(:mediaType))
            """,
            countQuery = """
            SELECT COUNT(g) FROM GalleryItem g
            WHERE (:category IS NULL OR :category = '' OR LOWER(g.category) = LOWER(:category))
              AND (:albumName IS NULL OR :albumName = '' OR LOWER(COALESCE(g.albumName, '')) = LOWER(:albumName))
              AND (:mediaType IS NULL OR :mediaType = '' OR UPPER(g.mediaType) = UPPER(:mediaType))
            """)
    Page<GalleryItem> searchGallery(
            @Param("category") String category,
            @Param("albumName") String albumName,
            @Param("mediaType") String mediaType,
            Pageable pageable);
}
