package edu.mru.quantanova.repository;

import edu.mru.quantanova.entity.Team;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamRepository extends JpaRepository<Team, Long> {
    Optional<Team> findByTeamCode(String teamCode);
    boolean existsByEventIdAndTeamNameIgnoreCase(Long eventId, String teamName);
    List<Team> findByEventId(Long eventId);

    @Query("""
            SELECT t FROM Team t
            JOIN FETCH t.event e
            JOIN FETCH t.leaderUser l
            WHERE e.id = :eventId
            ORDER BY t.id ASC
            """)
    List<Team> findByEventIdWithDetails(@Param("eventId") Long eventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Team t WHERE t.teamCode = :teamCode")
    Optional<Team> findByTeamCodeForUpdate(@Param("teamCode") String teamCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Team t WHERE t.id = :id")
    Optional<Team> findByIdForUpdate(@Param("id") Long id);
}
