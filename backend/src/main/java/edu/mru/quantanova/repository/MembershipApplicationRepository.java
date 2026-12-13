package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.MembershipApplication;
import edu.mru.quantanova.entity.enums.ApplicationStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MembershipApplicationRepository extends JpaRepository<MembershipApplication, Long> {
    List<MembershipApplication> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<MembershipApplication> findFirstByUserIdAndStatusIn(Long userId, List<ApplicationStatus> statuses);
    Page<MembershipApplication> findByStatus(ApplicationStatus status, Pageable pageable);
    long countByStatus(ApplicationStatus status);

    @Query("""
            SELECT a FROM MembershipApplication a
            JOIN FETCH a.user u
            LEFT JOIN FETCH a.reviewedBy rb
            WHERE u.id = :userId
            ORDER BY a.createdAt DESC
            """)
    List<MembershipApplication> findByUserIdWithDetailsOrderByCreatedAtDesc(@Param("userId") Long userId);

    @Query(value = """
            SELECT a FROM MembershipApplication a
            JOIN FETCH a.user u
            LEFT JOIN FETCH a.reviewedBy rb
            WHERE (:status IS NULL OR a.status = :status)
              AND (:category IS NULL OR a.membershipCategory = :category)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(a.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.universityEmail) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.studentId) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.department) LIKE LOWER(CONCAT('%', :q, '%')))
            """,
            countQuery = """
            SELECT COUNT(a) FROM MembershipApplication a
            WHERE (:status IS NULL OR a.status = :status)
              AND (:category IS NULL OR a.membershipCategory = :category)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(a.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.universityEmail) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.studentId) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.department) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<MembershipApplication> searchApplications(
            @Param("status") ApplicationStatus status,
            @Param("category") MembershipCategory category,
            @Param("q") String q,
            Pageable pageable);
}
