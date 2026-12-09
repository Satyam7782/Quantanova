package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.enums.EventStatus;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRepository extends JpaRepository<Event, Long> {
    Optional<Event> findBySlug(String slug);
    boolean existsBySlug(String slug);
    Page<Event> findByEventStatus(EventStatus eventStatus, Pageable pageable);
    Page<Event> findByEventStatusNot(EventStatus eventStatus, Pageable pageable);
    long countByEventStatus(EventStatus eventStatus);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);
}
