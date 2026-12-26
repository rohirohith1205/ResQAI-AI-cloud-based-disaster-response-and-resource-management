package com.disaster.repository;

import com.disaster.entity.StatusTimeline;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface StatusTimelineRepository extends JpaRepository<StatusTimeline, Long> {
    List<StatusTimeline> findByDisasterIdOrderByChangedAtAsc(Long disasterId);
    void deleteByDisasterId(Long disasterId);

    /** Load all timeline rows at once to avoid N+1 in AnalyticsService. */
    @Query("SELECT t FROM StatusTimeline t LEFT JOIN FETCH t.disaster ORDER BY t.disaster.id ASC, t.changedAt ASC")
    List<StatusTimeline> findAllOrderedByDisasterAndTime();
}
