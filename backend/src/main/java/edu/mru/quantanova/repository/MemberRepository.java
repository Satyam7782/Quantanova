package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Member;
import edu.mru.quantanova.entity.enums.MemberStatus;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, Long> {
    Optional<Member> findByUserId(Long userId);
    boolean existsByUserId(Long userId);
    Page<Member> findByStatus(MemberStatus status, Pageable pageable);
    long countByStatus(MemberStatus status);
}
