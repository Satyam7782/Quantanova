package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.ContactMessage;
import edu.mru.quantanova.entity.enums.ContactMessageStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {
    Page<ContactMessage> findByStatus(ContactMessageStatus status, Pageable pageable);
    long countByStatus(ContactMessageStatus status);
}
