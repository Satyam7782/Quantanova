package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.CommitteeMember;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommitteeMemberRepository extends JpaRepository<CommitteeMember, Long> {
    List<CommitteeMember> findByActiveTrueOrderByDisplayOrderAsc();
}
