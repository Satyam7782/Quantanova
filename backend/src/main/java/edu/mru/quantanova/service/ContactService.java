package edu.mru.quantanova.service;

import edu.mru.quantanova.dto.PagedResponse;
import edu.mru.quantanova.dto.content.ContentDtos.ContactMessageDto;
import edu.mru.quantanova.dto.content.ContentDtos.ContactRequest;
import edu.mru.quantanova.dto.content.ContentDtos.UpdateContactStatusRequest;
import edu.mru.quantanova.entity.ContactMessage;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.ContactMessageStatus;
import edu.mru.quantanova.exception.ResourceNotFoundException;
import edu.mru.quantanova.mapper.DomainMapper;
import edu.mru.quantanova.repository.ContactMessageRepository;
import edu.mru.quantanova.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactService {

    private final ContactMessageRepository contactRepository;
    private final UserRepository userRepository;
    private final DomainMapper mapper;
    private final AuditService auditService;

    public ContactService(
            ContactMessageRepository contactRepository,
            UserRepository userRepository,
            DomainMapper mapper,
            AuditService auditService) {
        this.contactRepository = contactRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    @Transactional
    public ContactMessageDto submitMessage(ContactRequest request) {
        ContactMessage msg = new ContactMessage();
        msg.setSenderName(request.senderName().trim());
        msg.setSenderEmail(request.senderEmail().trim().toLowerCase());
        msg.setSubject(request.subject().trim());
        msg.setMessage(request.message().trim());
        msg.setStatus(ContactMessageStatus.NEW);
        ContactMessage saved = contactRepository.save(msg);
        return mapper.toContactDto(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ContactMessageDto> listMessages(ContactMessageStatus status, Pageable pageable) {
        Page<ContactMessage> page = status != null
                ? contactRepository.findByStatus(status, pageable)
                : contactRepository.findAll(pageable);
        return PagedResponse.from(page.map(mapper::toContactDto));
    }

    @Transactional
    public ContactMessageDto updateStatus(Long actorId, Long messageId, UpdateContactStatusRequest request) {
        User actor = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found"));
        ContactMessage msg = contactRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Contact message not found"));
        msg.setStatus(request.status());
        msg.setHandledBy(actor);
        ContactMessage saved = contactRepository.save(msg);
        auditService.record(actor, "CONTACT_STATUS_UPDATED", "contact_messages", saved.getId().toString(), null);
        return mapper.toContactDto(saved);
    }
}
