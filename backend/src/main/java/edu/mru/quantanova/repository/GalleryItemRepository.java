package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.GalleryItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GalleryItemRepository extends JpaRepository<GalleryItem, Long> {
    Page<GalleryItem> findByCategoryIgnoreCase(String category, Pageable pageable);
}
