package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.MembershipApplication;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MembershipApplicationRepository extends JpaRepository<MembershipApplication, Long> {
    List<MembershipApplication> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<MembershipApplication> findFirstByUserIdAndStatusIn(Long userId, List<ApplicationStatus> statuses);
    Page<MembershipApplication> findByStatus(ApplicationStatus status, Pageable pageable);
    long countByStatus(ApplicationStatus status);
}
