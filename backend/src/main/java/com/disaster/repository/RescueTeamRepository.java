package com.disaster.repository;

import com.disaster.entity.RescueTeam;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface RescueTeamRepository extends JpaRepository<RescueTeam, Long> {
    List<RescueTeam> findByStatus(String status);
    List<RescueTeam> findByAssignedDisasterId(Long disasterId);
    List<RescueTeam> findByStatusIn(List<String> statuses);

    /** Lightweight paginated list – avoids lazy-loading assignedDisaster on every row. */
    @Query("SELECT t FROM RescueTeam t LEFT JOIN FETCH t.assignedDisaster ORDER BY t.id ASC")
    List<RescueTeam> findAllWithDisaster(Pageable pageable);

    @Query("SELECT t FROM RescueTeam t LEFT JOIN FETCH t.assignedDisaster ORDER BY t.id ASC")
    List<RescueTeam> findAllWithDisaster();

    /** Count by status for availability overview (avoids full entity load). */
    long countByStatus(String status);
}
