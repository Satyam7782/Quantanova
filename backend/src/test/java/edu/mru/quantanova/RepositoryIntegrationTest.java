package edu.mru.quantanova;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import edu.mru.quantanova.entity.Event;
import edu.mru.quantanova.entity.EventRegistration;
import edu.mru.quantanova.entity.Project;
import edu.mru.quantanova.entity.TechnologyDomain;
import edu.mru.quantanova.entity.User;
import edu.mru.quantanova.entity.enums.EventRegistrationStatus;
import edu.mru.quantanova.entity.enums.Role;
import edu.mru.quantanova.repository.EventRegistrationRepository;
import edu.mru.quantanova.repository.EventRepository;
import edu.mru.quantanova.repository.ProjectRepository;
import edu.mru.quantanova.repository.TechnologyDomainRepository;
import edu.mru.quantanova.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
class RepositoryIntegrationTest {

    @Autowired private UserRepository userRepository;
    @Autowired private EventRepository eventRepository;
    @Autowired private EventRegistrationRepository registrationRepository;
    @Autowired private TechnologyDomainRepository domainRepository;
    @Autowired private ProjectRepository projectRepository;

    @Test
    void enforcesUniqueEventUserRegistrationConstraint() {
        User u = new User();
        u.setFullName("Test Student");
        u.setEmail("student1@mru.edu.in");
        u.setStudentId("MRU2601");
        u.setPasswordHash("hashed");
        u.setRole(Role.STUDENT);
        User savedUser = userRepository.saveAndFlush(u);

        Event evt = new Event();
        evt.setTitle("Quantum Lab");
        evt.setSlug("quantum-lab");
        evt.setDescription("Hands-on lab");
        evt.setEventDatetime(Instant.now().plus(5, ChronoUnit.DAYS));
        evt.setRegistrationDeadline(Instant.now().plus(4, ChronoUnit.DAYS));
        evt.setVenue("Seminar Hall");
        evt.setEligibility("All");
        evt.setSeatLimit(60);
        evt.setCreatedBy(savedUser);
        Event savedEvent = eventRepository.saveAndFlush(evt);

        EventRegistration r1 = new EventRegistration();
        r1.setEvent(savedEvent);
        r1.setUser(savedUser);
        registrationRepository.saveAndFlush(r1);

        assertEquals(1L, registrationRepository.countByEventIdAndStatus(savedEvent.getId(), EventRegistrationStatus.REGISTERED));

        EventRegistration duplicate = new EventRegistration();
        duplicate.setEvent(savedEvent);
        duplicate.setUser(savedUser);
        assertThrows(DataIntegrityViolationException.class, () -> registrationRepository.saveAndFlush(duplicate));
    }

    @Test
    void persistsDomainAndProjectRelationshipAndSupportsPagedSlugQuery() {
        TechnologyDomain domain = new TechnologyDomain();
        domain.setName("Quantum Computing");
        domain.setSlug("quantum-computing");
        domain.setTagline("Qubits & circuits");
        domain.setIntroduction("Intro");
        domain.setLearningOpportunities("Labs");
        domain.setActivities("Jams");
        TechnologyDomain savedDomain = domainRepository.saveAndFlush(domain);

        Project project = new Project();
        project.setDomain(savedDomain);
        project.setTitle("VQE Simulator");
        project.setSummary("Summary");
        project.setDetails("Details");
        project.setLeadNames("Team");
        projectRepository.saveAndFlush(project);

        assertEquals(1L, projectRepository.findByDomainSlug("quantum-computing", PageRequest.of(0, 10)).getTotalElements());
    }
}
