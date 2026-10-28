package com.disaster.repository;

import com.disaster.entity.RescueVehicle;
import com.disaster.enums.VehicleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface RescueVehicleRepository extends JpaRepository<RescueVehicle, Long> {
    List<RescueVehicle> findByTeamId(Long teamId);
    List<RescueVehicle> findByStatus(VehicleStatus status);
    List<RescueVehicle> findByTeamIdAndStatus(Long teamId, VehicleStatus status);
    List<RescueVehicle> findByAssignedMissionId(Long missionId);
    long countByTeamIdAndStatus(Long teamId, VehicleStatus status);

    @Query("SELECT v FROM RescueVehicle v LEFT JOIN FETCH v.team LEFT JOIN FETCH v.assignedMission ORDER BY v.id ASC")
    List<RescueVehicle> findAllWithDetails();
}
