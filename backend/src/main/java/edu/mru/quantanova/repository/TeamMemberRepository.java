package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.TeamMember;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamMemberRepository extends JpaRepository<TeamMember, Long> {
    long countByTeamId(Long teamId);
    boolean existsByTeamIdAndUserId(Long teamId, Long userId);
    List<TeamMember> findByTeamId(Long teamId);
    List<TeamMember> findByTeamIdOrderByJoinedAtAscIdAsc(Long teamId);
    List<TeamMember> findByUserId(Long userId);
    void deleteByTeamIdAndUserId(Long teamId, Long userId);
}
