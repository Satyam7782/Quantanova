package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    Page<AuditLog> findByActorUserIdOrderByCreatedAtDesc(Long actorUserId, Pageable pageable);
    Page<AuditLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("""
            SELECT l FROM AuditLog l
            WHERE (:action IS NULL OR :action = '' OR LOWER(l.action) LIKE LOWER(CONCAT('%', :action, '%')))
              AND (:actorRole IS NULL OR :actorRole = '' OR l.actorRole = :actorRole)
              AND (:targetEntity IS NULL OR :targetEntity = '' OR LOWER(l.targetEntity) = LOWER(:targetEntity))
            ORDER BY l.createdAt DESC
            """)
    Page<AuditLog> searchLogs(
            @Param("action") String action,
            @Param("actorRole") String actorRole,
            @Param("targetEntity") String targetEntity,
            Pageable pageable);
}
