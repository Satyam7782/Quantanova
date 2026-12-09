package edu.mru.quantanova.service;

import edu.mru.quantanova.entity.AuditLog;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(User actor, String action, String targetEntity, String targetId, String detailsJson) {
        AuditLog log = new AuditLog();
        log.setActorUser(actor);
        log.setActorRole(actor != null ? actor.getRole().name() : "SYSTEM");
        log.setAction(action);
        log.setTargetEntity(targetEntity);
        log.setTargetId(targetId);
        log.setDetailsJson(detailsJson);
        auditLogRepository.save(log);
    }
}
