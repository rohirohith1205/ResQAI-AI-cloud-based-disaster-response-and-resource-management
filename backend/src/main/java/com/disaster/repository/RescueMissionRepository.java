package com.disaster.repository;

import com.disaster.entity.RescueMission;
import com.disaster.enums.MissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface RescueMissionRepository extends JpaRepository<RescueMission, Long> {
    List<RescueMission> findByTeamIdOrderByIdDesc(Long teamId);
    List<RescueMission> findByDisasterIdOrderByIdDesc(Long disasterId);
    List<RescueMission> findByStatusOrderByIdDesc(MissionStatus status);
    List<RescueMission> findByTeamIdAndStatusOrderByIdDesc(Long teamId, MissionStatus status);
    List<RescueMission> findByTeamIdAndStatusInOrderByIdDesc(Long teamId, List<MissionStatus> statuses);
    List<RescueMission> findByDestinationHospitalIdAndStatusOrderByArrivalReportedAtAsc(Long hospitalId, MissionStatus status);
    List<RescueMission> findByDestinationShelterIdAndStatusOrderByArrivalReportedAtAsc(Long shelterId, MissionStatus status);
    List<RescueMission> findAllByOrderByIdDesc();
    long countByStatus(MissionStatus status);

    @Query("SELECT m FROM RescueMission m LEFT JOIN FETCH m.team ORDER BY m.id DESC")
    List<RescueMission> findAllWithTeam();
}
