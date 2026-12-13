package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.TeamMember;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamMemberRepository extends JpaRepository<TeamMember, Long> {
    long countByTeamId(Long teamId);
    boolean existsByTeamIdAndUserId(Long teamId, Long userId);
    List<TeamMember> findByTeamId(Long teamId);
    List<TeamMember> findByTeamIdOrderByJoinedAtAscIdAsc(Long teamId);
    List<TeamMember> findByUserId(Long userId);
    void deleteByTeamIdAndUserId(Long teamId, Long userId);

    @Query("SELECT DISTINCT tm.team.id FROM TeamMember tm WHERE tm.user.id = :userId")
    List<Long> findTeamIdsByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT tm FROM TeamMember tm
            JOIN FETCH tm.team t
            JOIN FETCH t.event e
            JOIN FETCH t.leaderUser l
            JOIN FETCH tm.user u
            WHERE t.id IN :teamIds
            ORDER BY t.id ASC, tm.joinedAt ASC, tm.id ASC
            """)
    List<TeamMember> findByTeamIdInWithDetails(@Param("teamIds") Collection<Long> teamIds);

    @Query("""
            SELECT tm FROM TeamMember tm
            JOIN FETCH tm.user u
            WHERE tm.team.id = :teamId
            ORDER BY tm.joinedAt ASC, tm.id ASC
            """)
    List<TeamMember> findByTeamIdWithDetails(@Param("teamId") Long teamId);
}
