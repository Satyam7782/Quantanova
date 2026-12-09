package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Long> {
    long countByEventIdAndStatus(Long eventId, EventRegistrationStatus status);
    Optional<EventRegistration> findByEventIdAndUserId(Long eventId, Long userId);
    List<EventRegistration> findByUserIdOrderByRegisteredAtDesc(Long userId);
    List<EventRegistration> findByEventIdOrderByRegisteredAtAsc(Long eventId);
    List<EventRegistration> findByEventIdAndStatusOrderByRegisteredAtAsc(Long eventId, EventRegistrationStatus status);
}
