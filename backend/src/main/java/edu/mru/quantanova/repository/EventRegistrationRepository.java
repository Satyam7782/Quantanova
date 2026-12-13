package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Long> {
    long countByEventIdAndStatus(Long eventId, EventRegistrationStatus status);

    @Query("""
            SELECT r.event.id, COUNT(r.id)
            FROM EventRegistration r
            WHERE r.event.id IN :eventIds
              AND r.status = :status
            GROUP BY r.event.id
            """)
    List<Object[]> countByEventIdsAndStatus(
            @Param("eventIds") Collection<Long> eventIds,
            @Param("status") EventRegistrationStatus status);

    Optional<EventRegistration> findByEventIdAndUserId(Long eventId, Long userId);
    List<EventRegistration> findByUserIdOrderByRegisteredAtDesc(Long userId);
    List<EventRegistration> findByEventIdOrderByRegisteredAtAsc(Long eventId);
    List<EventRegistration> findByEventIdAndStatusOrderByRegisteredAtAsc(Long eventId, EventRegistrationStatus status);

    @Query("""
            SELECT r FROM EventRegistration r
            JOIN FETCH r.event e
            JOIN FETCH r.user u
            LEFT JOIN FETCH r.team t
            WHERE u.id = :userId
            ORDER BY r.registeredAt DESC
            """)
    List<EventRegistration> findByUserIdWithDetailsOrderByRegisteredAtDesc(@Param("userId") Long userId);

    @Query("""
            SELECT r FROM EventRegistration r
            JOIN FETCH r.event e
            JOIN FETCH r.user u
            LEFT JOIN FETCH r.team t
            WHERE e.id = :eventId
            ORDER BY r.registeredAt ASC
            """)
    List<EventRegistration> findByEventIdWithDetailsOrderByRegisteredAtAsc(@Param("eventId") Long eventId);
}
