package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.enums.MemberStatus;
import edu.mru.quantanova.entity.enums.MembershipCategory;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MemberRepository extends JpaRepository<Member, Long> {
    Optional<Member> findByUserId(Long userId);
    boolean existsByUserId(Long userId);
    Page<Member> findByStatus(MemberStatus status, Pageable pageable);
    long countByStatus(MemberStatus status);

    @Query("SELECT m FROM Member m JOIN FETCH m.user u WHERE u.id = :userId")
    Optional<Member> findByUserIdWithUser(@Param("userId") Long userId);

    @Query("""
            SELECT m FROM Member m
            JOIN FETCH m.user u
            JOIN FETCH m.application a
            WHERE m.id = :id
            """)
    Optional<Member> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT m FROM Member m
            JOIN FETCH m.user u
            WHERE (:status IS NULL OR m.status = :status)
            ORDER BY m.id ASC
            """)
    List<Member> findAllWithUserByStatus(@Param("status") MemberStatus status);

    @Query(value = """
            SELECT m FROM Member m JOIN FETCH m.user u
            WHERE (:status IS NULL OR m.status = :status)
              AND (:category IS NULL OR m.category = :category)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(m.membershipCode) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.studentId) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(u.department, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """,
            countQuery = """
            SELECT COUNT(m) FROM Member m JOIN m.user u
            WHERE (:status IS NULL OR m.status = :status)
              AND (:category IS NULL OR m.category = :category)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(m.membershipCode) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.studentId) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(u.department, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Member> searchMembers(
            @Param("status") MemberStatus status,
            @Param("category") MembershipCategory category,
            @Param("q") String q,
            Pageable pageable);
}
