package com.disaster.service;

import com.disaster.dto.MissionEventDTO;
import com.disaster.dto.RescueMissionDTO;
import com.disaster.enums.MissionStatus;
import java.time.LocalDateTime;
import java.util.List;

public interface MissionService {
    List<RescueMissionDTO> getAll();
    RescueMissionDTO getById(Long id);
    RescueMissionDTO create(RescueMissionDTO dto, String actor);
    RescueMissionDTO update(Long id, RescueMissionDTO dto, String actor);
    void delete(Long id);
    List<RescueMissionDTO> getByTeam(Long teamId);
    List<RescueMissionDTO> getByTeamAndStatus(Long teamId, MissionStatus status);
    List<RescueMissionDTO> getByDisaster(Long disasterId);
    List<RescueMissionDTO> getByStatus(MissionStatus status);
    RescueMissionDTO updateStatus(Long id, MissionStatus status, String reason, String actor);
    List<MissionEventDTO> getEvents(Long missionId);
    List<MissionStatus> getAllowedTransitions(MissionStatus status);
    List<RescueMissionDTO> getRescueManagerOperations();
    RescueMissionDTO getRescueManagerOperation(Long id);
    List<MissionEventDTO> getRescueManagerEvents(Long id);
    RescueMissionDTO acknowledge(Long id, String actor);
    RescueMissionDTO startRescue(Long id, String actor);
    RescueMissionDTO selectDestination(Long id, String type, Long destinationId, String dispatchPlan, String actor);
    RescueMissionDTO markEnRoute(Long id, String actor);
    RescueMissionDTO reportArrival(Long id, LocalDateTime arrivedAt, String actor);
    List<RescueMissionDTO> getAwaitingArrivalConfirmation(String type);
    List<RescueMissionDTO> getIncomingByDestinationType(String type);
    RescueMissionDTO confirmArrival(Long id, String type, Long facilityId, String actor);
    RescueMissionDTO confirmArrival(Long id, String type, Long facilityId, String actor, Integer arrivedCount);
    RescueMissionDTO completeOperation(Long id, String actor);
}
