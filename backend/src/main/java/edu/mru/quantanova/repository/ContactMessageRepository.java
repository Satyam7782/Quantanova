package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.ContactMessage;
import edu.mru.quantanova.entity.enums.ContactMessageStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {
    Page<ContactMessage> findByStatus(ContactMessageStatus status, Pageable pageable);
    long countByStatus(ContactMessageStatus status);

    @Query("""
            SELECT c FROM ContactMessage c
            WHERE (:status IS NULL OR c.status = :status)
              AND (:inquiryType IS NULL OR :inquiryType = '' OR UPPER(c.inquiryType) = UPPER(:inquiryType))
              AND (:q IS NULL OR :q = ''
                   OR LOWER(c.senderName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.senderEmail) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.subject) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<ContactMessage> searchMessages(
            @Param("status") ContactMessageStatus status,
            @Param("inquiryType") String inquiryType,
            @Param("q") String q,
            Pageable pageable);
}
