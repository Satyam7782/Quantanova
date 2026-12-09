package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.enums.EventStatus;
import edu.mru.quantanova.entity.enums.RegistrationStatus;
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

    @Query("""
            SELECT e FROM Event e
            WHERE (:includeDrafts = true OR e.eventStatus <> edu.mru.quantanova.entity.enums.EventStatus.DRAFT)
              AND (:status IS NULL OR e.eventStatus = :status)
              AND (:regStatus IS NULL OR e.registrationStatus = :regStatus)
              AND (:teamOnly IS NULL OR e.allowTeamRegistration = :teamOnly)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(e.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(e.venue) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Event> searchEvents(
            @Param("includeDrafts") boolean includeDrafts,
            @Param("status") EventStatus status,
            @Param("regStatus") RegistrationStatus regStatus,
            @Param("teamOnly") Boolean teamOnly,
            @Param("q") String q,
            Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);
}
