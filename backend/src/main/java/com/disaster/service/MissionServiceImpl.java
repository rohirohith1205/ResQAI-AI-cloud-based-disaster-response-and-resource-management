package com.disaster.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.disaster.config.WebSocketConfig;
import com.disaster.dto.MissionEventDTO;
import com.disaster.dto.RescueMissionDTO;
import com.disaster.entity.Disaster;
import com.disaster.entity.MissionEvent;
import com.disaster.entity.RescueMission;
import com.disaster.entity.RescueTeam;
import com.disaster.entity.RescueVehicle;
import com.disaster.entity.Hospital;
import com.disaster.entity.Shelter;
import com.disaster.entity.Role;
import com.disaster.entity.User;
import com.disaster.entity.DisasterStatus;
import com.disaster.enums.MissionEventType;
import com.disaster.enums.MissionStatus;
import com.disaster.enums.VehicleStatus;
import com.disaster.dto.StatusUpdateRequest;
import com.disaster.exception.ResourceNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import com.disaster.repository.DisasterRepository;
import com.disaster.repository.MissionEventRepository;
import com.disaster.repository.RescueMissionRepository;
import com.disaster.repository.RescueTeamRepository;
import com.disaster.repository.RescueVehicleRepository;
import com.disaster.repository.HospitalRepository;
import com.disaster.repository.ShelterRepository;
import com.disaster.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class MissionServiceImpl implements MissionService {

    private static final Map<MissionStatus, List<MissionStatus>> ALLOWED_TRANSITIONS = Map.of(
            MissionStatus.PENDING, List.of(MissionStatus.ASSIGNED, MissionStatus.CANCELLED),
            MissionStatus.ASSIGNED, List.of(MissionStatus.IN_PROGRESS, MissionStatus.CANCELLED),
            MissionStatus.IN_PROGRESS, List.of(MissionStatus.CANCELLED),
            MissionStatus.ARRIVAL_CONFIRMED, List.of(MissionStatus.COMPLETED),
            MissionStatus.COMPLETED, List.of(),
            MissionStatus.CANCELLED, List.of()
    );

    private static final String ALPHANUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final RescueMissionRepository missionRepository;
    private final MissionEventRepository eventRepository;
    private final RescueTeamRepository teamRepository;
    private final DisasterRepository disasterRepository;
    private final RescueVehicleRepository vehicleRepository;
    private final DisasterService disasterService;
    private final WebSocketConfig webSocketConfig;
    private final HospitalRepository hospitalRepository;
    private final ShelterRepository shelterRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    public MissionServiceImpl(RescueMissionRepository missionRepository,
                              MissionEventRepository eventRepository,
                              RescueTeamRepository teamRepository,
                              DisasterRepository disasterRepository,
                              RescueVehicleRepository vehicleRepository,
                              DisasterService disasterService,
                              WebSocketConfig webSocketConfig,
                              HospitalRepository hospitalRepository,
                              ShelterRepository shelterRepository,
                              UserRepository userRepository,
                              NotificationService notificationService,
                              ObjectMapper objectMapper) {
        this.missionRepository = missionRepository;
        this.eventRepository = eventRepository;
        this.teamRepository = teamRepository;
        this.disasterRepository = disasterRepository;
        this.vehicleRepository = vehicleRepository;
        this.disasterService = disasterService;
        this.webSocketConfig = webSocketConfig;
        this.hospitalRepository = hospitalRepository;
        this.shelterRepository = shelterRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getAll() {
        return missionRepository.findAllByOrderByIdDesc().stream().map(RescueMissionDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RescueMissionDTO getById(Long id) {
        return RescueMissionDTO.fromEntity(findMission(id));
    }

    @Override
    @Transactional
    public RescueMissionDTO create(RescueMissionDTO dto, String actor) {
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw new IllegalArgumentException("Mission title is required");
        }
        if (dto.getTeamId() == null) {
            throw new IllegalArgumentException("A rescue team must be assigned to the mission");
        }
        if (dto.getDisasterId() == null) {
            throw new IllegalArgumentException("A disaster must be assigned to the mission");
        }
        RescueTeam team = teamRepository.findById(dto.getTeamId())
                .orElseThrow(() -> new ResourceNotFoundException("Rescue team not found with id: " + dto.getTeamId()));
        Disaster disaster = disasterRepository.findById(dto.getDisasterId())
                .orElseThrow(() -> new ResourceNotFoundException("Disaster not found with id: " + dto.getDisasterId()));
        RescueVehicle vehicle = null;
        if (!dto.isOverrideUnavailable() && !"AVAILABLE".equalsIgnoreCase(team.getStatus())) {
            throw new IllegalArgumentException("Rescue team is not available for assignment");
        }
        if (dto.getVehicleId() != null) {
            vehicle = vehicleRepository.findById(dto.getVehicleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Rescue vehicle not found with id: " + dto.getVehicleId()));
            if (vehicle.getTeam() == null || !vehicle.getTeam().getId().equals(team.getId())) {
                throw new IllegalArgumentException("Selected vehicle does not belong to the selected rescue team");
            }
            if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
                throw new IllegalArgumentException("Selected vehicle is not available for deployment");
            }
        }

        RescueMission mission = new RescueMission();
        mission.setMissionCode(generateMissionCode());
        mission.setTitle(dto.getTitle());
        mission.setMissionType(dto.getMissionType());
        mission.setDescription(dto.getDescription());
        mission.setTeam(team);
        mission.setDisaster(disaster);
        mission.setVehicle(vehicle);
        mission.setStatus(vehicle == null ? MissionStatus.PENDING : MissionStatus.ASSIGNED);
        mission.setPriority(dto.getPriority() != null ? dto.getPriority() : "MEDIUM");
        mission.setInstructions(dto.getInstructions());
        mission.setDispatchPlan(dto.getDispatchPlan());
        mission.setAssignedBy(actor);
        mission.setCreatedBy(actor);
        mission.setCreatedAt(LocalDateTime.now());
        mission.setStartTime(dto.getStartTime());
        mission.setEndTime(dto.getEndTime());
        mission = missionRepository.save(mission);

        team.setStatus("STANDING_BY");
        teamRepository.save(team);
        if (vehicle != null) {
            vehicle.setStatus(VehicleStatus.DEPLOYED);
            vehicle.setAssignedMission(mission);
            vehicle.setDeployedAt(LocalDateTime.now());
            vehicle.setReturnedAt(null);
            vehicleRepository.save(vehicle);
        }
        if (disaster.getStatus() == DisasterStatus.PENDING || disaster.getStatus() == DisasterStatus.VERIFIED) {
            StatusUpdateRequest statusUpdate = new StatusUpdateRequest();
            statusUpdate.setStatus(DisasterStatus.IN_PROGRESS);
            statusUpdate.setComment("Rescue mission " + mission.getMissionCode() + " assigned");
            disasterService.updateStatus(disaster.getId(), statusUpdate, actor);
        }

        recordEvent(mission, MissionEventType.CREATED, "Mission " + mission.getMissionCode() + " created and assigned to team " + team.getTeamName(), actor);
        notifyRescueManagers("New rescue assignment", "Operation " + mission.getMissionCode() + " is awaiting acknowledgement.");
        webSocketConfig.broadcastUpdate("MISSION_CREATED", RescueMissionDTO.fromEntity(mission));
        RescueMissionDTO response = RescueMissionDTO.fromEntity(mission);
        return response;
    }

    @Override
    @Transactional
    public RescueMissionDTO update(Long id, RescueMissionDTO dto, String actor) {
        RescueMission mission = findMission(id);
        boolean routeChanged = dto.getDispatchPlan() != null && !Objects.equals(mission.getDispatchPlan(), dto.getDispatchPlan());
        if (dto.getTitle() != null) mission.setTitle(dto.getTitle());
        if (dto.getMissionType() != null) mission.setMissionType(dto.getMissionType());
        if (dto.getDescription() != null) mission.setDescription(dto.getDescription());
        if (dto.getInstructions() != null) mission.setInstructions(dto.getInstructions());
        if (dto.getDispatchPlan() != null) mission.setDispatchPlan(dto.getDispatchPlan());
        if (routeChanged) applyDestinationFromPlan(mission, dto.getDispatchPlan());
        if (dto.getPriority() != null) mission.setPriority(dto.getPriority());
        if (dto.getStartTime() != null) mission.setStartTime(dto.getStartTime());
        if (dto.getEndTime() != null) mission.setEndTime(dto.getEndTime());
        mission = missionRepository.save(mission);
        if (routeChanged && isAdminAssignedOperation(mission)) {
            recordEvent(mission, MissionEventType.DESTINATION_SELECTED, "Route or destination plan updated by " + actor, actor);
            notifyRescueManagers("Admin updated operation route", "The route or destination plan for " + mission.getMissionCode() + " was updated.");
            webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        }
        return RescueMissionDTO.fromEntity(mission);
    }

    private void applyDestinationFromPlan(RescueMission mission, String dispatchPlan) {
        final JsonNode plan;
        try {
            plan = objectMapper.readTree(dispatchPlan);
        } catch (JsonProcessingException error) {
            throw new IllegalArgumentException("Dispatch plan must be valid JSON", error);
        }
        JsonNode destination = plan.has("destination") ? plan.get("destination") : plan.get("onwardDestination");
        if (destination == null) return;
        if (destination.isNull()) {
            mission.setDestinationHospital(null);
            mission.setDestinationShelter(null);
            return;
        }
        if (!destination.hasNonNull("id") || !destination.hasNonNull("type")) {
            throw new IllegalArgumentException("Dispatch plan destination needs a type and ID");
        }
        Long destinationId = destination.get("id").asLong();
        String type = destination.get("type").asText();
        if ("HOSPITAL".equalsIgnoreCase(type)) {
            Hospital hospital = hospitalRepository.findById(destinationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Destination hospital not found"));
            mission.setDestinationHospital(hospital);
            mission.setDestinationShelter(null);
        } else if ("SHELTER".equalsIgnoreCase(type)) {
            Shelter shelter = shelterRepository.findById(destinationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Destination shelter not found"));
            mission.setDestinationShelter(shelter);
            mission.setDestinationHospital(null);
        } else {
            throw new IllegalArgumentException("Dispatch plan destination must be a hospital or shelter");
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        eventRepository.deleteByMissionId(id);
        missionRepository.delete(findMission(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getByTeam(Long teamId) {
        return missionRepository.findByTeamIdOrderByIdDesc(teamId).stream().map(RescueMissionDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getByTeamAndStatus(Long teamId, MissionStatus status) {
        return missionRepository.findByTeamIdAndStatusOrderByIdDesc(teamId, status)
                .stream().map(RescueMissionDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getByDisaster(Long disasterId) {
        return missionRepository.findByDisasterIdOrderByIdDesc(disasterId).stream().map(RescueMissionDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getByStatus(MissionStatus status) {
        return missionRepository.findByStatusOrderByIdDesc(status).stream().map(RescueMissionDTO::fromEntity).toList();
    }

    @Override
    @Transactional
    public RescueMissionDTO updateStatus(Long id, MissionStatus status, String reason, String actor) {
        if (status == MissionStatus.COMPLETED) return completeOperation(id, actor);
        RescueMission mission = findMission(id);
        if (mission.getStatus() == status) {
            throw new IllegalArgumentException("Mission is already in status " + status);
        }
        if (!ALLOWED_TRANSITIONS.getOrDefault(mission.getStatus(), List.of()).contains(status)) {
            throw new IllegalArgumentException("Invalid mission status transition: " + mission.getStatus() + " -> " + status);
        }
        if (status == MissionStatus.IN_PROGRESS && mission.getAcknowledgedAt() == null) {
            throw new IllegalArgumentException("Acknowledge this assignment before starting rescue");
        }

        RescueTeam team = mission.getTeam();
        MissionStatus previous = mission.getStatus();
        mission.setStatus(status);
        String eventMessage = "Mission status changed from " + previous + " to " + status;

        switch (status) {
            case ASSIGNED -> {
                eventMessage = "Mission acknowledged and assigned to team " + (team != null ? team.getTeamName() : "");
                if (team != null) team.setStatus("STANDING_BY");
            }
            case IN_PROGRESS -> {
                mission.setStartTime(LocalDateTime.now());
                eventMessage = "Mission is now in progress";
                if (team != null) {
                    team.setStatus("ON_MISSION");
                    team.setDeployedAt(LocalDateTime.now());
                    team.setReturnedAt(null);
                    if (mission.getDisaster() != null) {
                        team.setAssignedDisaster(mission.getDisaster());
                    }
                }
            }
            case COMPLETED -> {
                mission.setCompletedAt(LocalDateTime.now());
                eventMessage = "Mission completed successfully";
                if (team != null) {
                    team.setStatus("AVAILABLE");
                    team.setReturnedAt(LocalDateTime.now());
                    team.setAssignedDisaster(null);
                }
            }
            case CANCELLED -> {
                mission.setCancelledAt(LocalDateTime.now());
                mission.setCancelledReason(reason);
                eventMessage = "Mission cancelled" + (reason != null && !reason.isBlank() ? " - " + reason : "");
                if (team != null) {
                    team.setStatus("AVAILABLE");
                    team.setAssignedDisaster(null);
                }
            }
            default -> { }
        }
        if (team != null) teamRepository.save(team);
        mission = missionRepository.save(mission);
        recordEvent(mission, MissionEventType.STATUS_CHANGED, eventMessage, actor);
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MissionEventDTO> getEvents(Long missionId) {
        return eventRepository.findByMissionIdOrderByOccurredAtDesc(missionId)
                .stream().map(MissionEventDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MissionStatus> getAllowedTransitions(MissionStatus status) {
        return ALLOWED_TRANSITIONS.getOrDefault(status, List.of());
    }

    @Override
    @Transactional
    public List<RescueMissionDTO> getRescueManagerOperations() {
        return missionRepository.findAllByOrderByIdDesc().stream()
                .filter(this::isAdminAssignedOperation)
                .peek(this::hydrateDestinationFromPlan)
                .map(RescueMissionDTO::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RescueMissionDTO getRescueManagerOperation(Long id) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        hydrateDestinationFromPlan(mission);
        return RescueMissionDTO.fromEntity(mission);
    }

    private void hydrateDestinationFromPlan(RescueMission mission) {
        if (mission.getDestinationHospital() != null || mission.getDestinationShelter() != null
                || mission.getDispatchPlan() == null || mission.getDispatchPlan().isBlank()) return;
        applyDestinationFromPlan(mission, mission.getDispatchPlan());
        if (mission.getDestinationHospital() != null || mission.getDestinationShelter() != null) {
            missionRepository.save(mission);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<MissionEventDTO> getRescueManagerEvents(Long id) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        return eventRepository.findByMissionIdOrderByOccurredAtDesc(id).stream()
                .map(MissionEventDTO::fromEntity).toList();
    }

    @Override
    @Transactional
    public RescueMissionDTO acknowledge(Long id, String actor) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getAcknowledgedAt() != null) throw new IllegalArgumentException("Assignment is already acknowledged");
        if (mission.getStatus() == MissionStatus.CANCELLED || mission.getStatus() == MissionStatus.COMPLETED) {
            throw new IllegalArgumentException("This operation is no longer active");
        }
        mission.setAcknowledgedAt(LocalDateTime.now());
        mission.setAcknowledgedBy(actor);
        mission = missionRepository.save(mission);
        if (mission.getDisaster() != null && mission.getDisaster().getStatus() != DisasterStatus.ASSIGNED) {
            StatusUpdateRequest statusUpdate = new StatusUpdateRequest();
            statusUpdate.setStatus(DisasterStatus.ASSIGNED);
            statusUpdate.setComment("Rescue Manager acknowledged operation " + mission.getMissionCode());
            disasterService.updateStatus(mission.getDisaster().getId(), statusUpdate, actor);
        }
        recordEvent(mission, MissionEventType.ACKNOWLEDGED, "Assignment acknowledged by " + actor, actor);
        notifyRescueManagers("Assignment acknowledged", "Operation " + mission.getMissionCode() + " was acknowledged.");
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional
    public RescueMissionDTO startRescue(Long id, String actor) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getAcknowledgedAt() == null) throw new IllegalArgumentException("Acknowledge this assignment before starting rescue");
        if (mission.getStatus() != MissionStatus.PENDING && mission.getStatus() != MissionStatus.ASSIGNED) {
            throw new IllegalArgumentException("Rescue can only start from an assigned operation");
        }
        LocalDateTime now = LocalDateTime.now();
        mission.setStatus(MissionStatus.IN_PROGRESS);
        mission.setRescueStartedAt(now);
        mission.setStartTime(now);
        RescueTeam team = mission.getTeam();
        team.setStatus("ON_MISSION");
        team.setDeployedAt(now);
        team.setReturnedAt(null);
        team.setAssignedDisaster(mission.getDisaster());
        teamRepository.save(team);
        mission = missionRepository.save(mission);
        if (mission.getDisaster().getStatus() != DisasterStatus.IN_PROGRESS) {
            StatusUpdateRequest statusUpdate = new StatusUpdateRequest();
            statusUpdate.setStatus(DisasterStatus.IN_PROGRESS);
            statusUpdate.setComment("Rescue operation " + mission.getMissionCode() + " started");
            disasterService.updateStatus(mission.getDisaster().getId(), statusUpdate, actor);
        }
        recordEvent(mission, MissionEventType.RESCUE_STARTED, "Rescue operation started", actor);
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional
    public RescueMissionDTO selectDestination(Long id, String type, Long destinationId, String dispatchPlan, String actor) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getStatus() != MissionStatus.IN_PROGRESS) {
            throw new IllegalArgumentException("A destination can only be selected while rescue is in progress");
        }
        if (type == null || destinationId == null) throw new IllegalArgumentException("Destination type and ID are required");
        if (dispatchPlan == null || dispatchPlan.isBlank()) throw new IllegalArgumentException("A calculated route is required");
        String normalizedType = type.toUpperCase();
        if ("HOSPITAL".equals(normalizedType)) {
            Hospital hospital = hospitalRepository.findById(destinationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Destination hospital not found"));
            mission.setDestinationHospital(hospital);
            mission.setDestinationShelter(null);
        } else if ("SHELTER".equals(normalizedType)) {
            Shelter shelter = shelterRepository.findById(destinationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Destination shelter not found"));
            mission.setDestinationShelter(shelter);
            mission.setDestinationHospital(null);
        } else {
            throw new IllegalArgumentException("Destination must be a hospital or shelter");
        }
        mission.setDispatchPlan(dispatchPlan);
        mission = missionRepository.save(mission);
        recordEvent(mission, MissionEventType.DESTINATION_SELECTED,
                "Destination selected: " + (mission.getDestinationHospital() != null
                        ? mission.getDestinationHospital().getName() : mission.getDestinationShelter().getName()), actor);
        notifyRescueManagers("Operation destination updated", "Operation " + mission.getMissionCode() + " has a new destination.");
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional
    public RescueMissionDTO markEnRoute(Long id, String actor) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getStatus() != MissionStatus.IN_PROGRESS) throw new IllegalArgumentException("Operation must be in rescue progress");
        if ((mission.getDestinationHospital() == null && mission.getDestinationShelter() == null)
                || mission.getDispatchPlan() == null || mission.getDispatchPlan().isBlank()) {
            throw new IllegalArgumentException("Select a destination and calculate its route first");
        }
        mission.setStatus(MissionStatus.EN_ROUTE_TO_DESTINATION);
        mission = missionRepository.save(mission);
        recordEvent(mission, MissionEventType.STATUS_CHANGED, "Team is en route to the selected destination", actor);
        notifyDestinationManagers(mission, "Incoming rescue transport",
                "Operation " + mission.getMissionCode() + " is en route to ");
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional
    public RescueMissionDTO reportArrival(Long id, LocalDateTime arrivedAt, String actor) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getStatus() != MissionStatus.EN_ROUTE_TO_DESTINATION
                && !(mission.getStatus() == MissionStatus.IN_PROGRESS
                && (mission.getDestinationHospital() != null || mission.getDestinationShelter() != null))) {
            throw new IllegalArgumentException("Operation is not en route to its destination");
        }
        if (arrivedAt == null || arrivedAt.isAfter(LocalDateTime.now().plusMinutes(5))) {
            throw new IllegalArgumentException("Enter a valid actual arrival time");
        }
        LocalDateTime now = LocalDateTime.now();
        mission.setArrivalReportedAt(arrivedAt);
        mission.setArrivalReportedBy(actor);
        mission.setStatus(MissionStatus.COMPLETED);
        mission.setCompletedAt(now);
        mission.setEndTime(now);
        RescueTeam team = mission.getTeam();
        if (team != null) {
            team.setStatus("AVAILABLE");
            team.setReturnedAt(now);
            team.setAssignedDisaster(null);
            teamRepository.save(team);
        }
        if (mission.getVehicle() != null) {
            mission.getVehicle().setStatus(VehicleStatus.AVAILABLE);
            mission.getVehicle().setAssignedMission(null);
            mission.getVehicle().setReturnedAt(now);
            vehicleRepository.save(mission.getVehicle());
        }
        mission = missionRepository.save(mission);
        if (mission.getDisaster() != null && mission.getDisaster().getStatus() != DisasterStatus.RESOLVED) {
            StatusUpdateRequest statusUpdate = new StatusUpdateRequest();
            statusUpdate.setStatus(DisasterStatus.RESOLVED);
            statusUpdate.setComment("Rescue operation " + mission.getMissionCode() + " resolved upon arrival");
            disasterService.updateStatus(mission.getDisaster().getId(), statusUpdate, actor);
        }
        recordEvent(mission, MissionEventType.ARRIVAL_REPORTED, "Arrival reported for " + arrivedAt.truncatedTo(ChronoUnit.MINUTES) + "; operation resolved", actor);
        notifyDestinationManagers(mission, "Arrival reported & operation resolved",
                "Operation " + mission.getMissionCode() + " arrived and was resolved at ");
        notifyRescueManagers("Operation resolved", "Operation " + mission.getMissionCode() + " is resolved.");
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getAwaitingArrivalConfirmation(String type) {
        if ("HOSPITAL".equalsIgnoreCase(type)) {
            return missionRepository.findAllByOrderByIdDesc().stream()
                    .filter(m -> isAdminAssignedOperation(m) && m.getDestinationHospital() != null && m.getStatus() == MissionStatus.ARRIVAL_REPORTED)
                    .map(RescueMissionDTO::fromEntity).toList();
        }
        if ("SHELTER".equalsIgnoreCase(type)) {
            return missionRepository.findAllByOrderByIdDesc().stream()
                    .filter(m -> isAdminAssignedOperation(m) && m.getDestinationShelter() != null && m.getStatus() == MissionStatus.ARRIVAL_REPORTED)
                    .map(RescueMissionDTO::fromEntity).toList();
        }
        throw new IllegalArgumentException("Facility type must be HOSPITAL or SHELTER");
    }

    @Override
    @Transactional(readOnly = true)
    public List<RescueMissionDTO> getIncomingByDestinationType(String type) {
        if ("HOSPITAL".equalsIgnoreCase(type)) {
            return missionRepository.findAllByOrderByIdDesc().stream()
                    .filter(m -> isAdminAssignedOperation(m) && m.getDestinationHospital() != null)
                    .map(RescueMissionDTO::fromEntity).toList();
        }
        if ("SHELTER".equalsIgnoreCase(type)) {
            return missionRepository.findAllByOrderByIdDesc().stream()
                    .filter(m -> isAdminAssignedOperation(m) && m.getDestinationShelter() != null)
                    .map(RescueMissionDTO::fromEntity).toList();
        }
        throw new IllegalArgumentException("Facility type must be HOSPITAL or SHELTER");
    }

    @Override
    @Transactional
    public RescueMissionDTO confirmArrival(Long id, String type, Long facilityId, String actor) {
        return confirmArrival(id, type, facilityId, actor, null);
    }

    @Override
    @Transactional
    public RescueMissionDTO confirmArrival(Long id, String type, Long facilityId, String actor, Integer arrivedCount) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getStatus() != MissionStatus.ARRIVAL_REPORTED) throw new IllegalArgumentException("No reported arrival is awaiting confirmation");
        boolean matches;
        if ("HOSPITAL".equalsIgnoreCase(type)) {
            matches = mission.getDestinationHospital() != null && mission.getDestinationHospital().getId().equals(facilityId);
            if (matches && arrivedCount != null && arrivedCount > 0) {
                Hospital hospital = mission.getDestinationHospital();
                hospital.setAvailableBeds(Math.max(0, hospital.getAvailableBeds() - arrivedCount));
                hospitalRepository.save(hospital);
            }
        } else if ("SHELTER".equalsIgnoreCase(type)) {
            matches = mission.getDestinationShelter() != null && mission.getDestinationShelter().getId().equals(facilityId);
            if (matches && arrivedCount != null && arrivedCount > 0) {
                Shelter shelter = mission.getDestinationShelter();
                shelter.setOccupancy(Math.max(0, shelter.getOccupancy() + arrivedCount));
                shelterRepository.save(shelter);
            }
        } else {
            throw new IllegalArgumentException("Facility type must be HOSPITAL or SHELTER");
        }
        if (!matches) throw new IllegalArgumentException("Only the selected destination can confirm this arrival");
        mission.setArrivalConfirmedAt(LocalDateTime.now());
        mission.setArrivalConfirmedBy(actor);
        mission.setStatus(MissionStatus.ARRIVAL_CONFIRMED);
        mission = missionRepository.save(mission);
        String detail = arrivedCount != null && arrivedCount > 0
                ? "Destination arrival confirmed by " + actor + " (" + arrivedCount + " arrived)"
                : "Destination arrival confirmed by " + actor;
        recordEvent(mission, MissionEventType.ARRIVAL_CONFIRMED, detail, actor);
        notifyRescueManagers("Arrival confirmed", "Destination confirmed arrival for operation " + mission.getMissionCode() + ".");
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    @Override
    @Transactional
    public RescueMissionDTO completeOperation(Long id, String actor) {
        RescueMission mission = findMission(id);
        requireAssignedOperation(mission);
        if (mission.getStatus() != MissionStatus.ARRIVAL_CONFIRMED || mission.getArrivalConfirmedAt() == null) {
            throw new IllegalArgumentException("The destination must confirm arrival before operation completion");
        }
        LocalDateTime now = LocalDateTime.now();
        mission.setStatus(MissionStatus.COMPLETED);
        mission.setCompletedAt(now);
        mission.setEndTime(now);
        RescueTeam team = mission.getTeam();
        if (team != null) {
            team.setStatus("AVAILABLE");
            team.setReturnedAt(now);
            team.setAssignedDisaster(null);
            teamRepository.save(team);
        }
        if (mission.getVehicle() != null) {
            mission.getVehicle().setStatus(VehicleStatus.AVAILABLE);
            mission.getVehicle().setAssignedMission(null);
            mission.getVehicle().setReturnedAt(now);
            vehicleRepository.save(mission.getVehicle());
        }
        mission = missionRepository.save(mission);
        if (mission.getDisaster() != null && mission.getDisaster().getStatus() != DisasterStatus.RESOLVED) {
            StatusUpdateRequest statusUpdate = new StatusUpdateRequest();
            statusUpdate.setStatus(DisasterStatus.RESOLVED);
            statusUpdate.setComment("Rescue operation " + mission.getMissionCode() + " completed after destination arrival confirmation");
            disasterService.updateStatus(mission.getDisaster().getId(), statusUpdate, actor);
        }
        recordEvent(mission, MissionEventType.COMPLETED, "Operation completed after confirmed arrival", actor);
        notifyRescueManagers("Operation completed", "Operation " + mission.getMissionCode() + " is complete.");
        webSocketConfig.broadcastUpdate("MISSION_STATUS", RescueMissionDTO.fromEntity(mission));
        return RescueMissionDTO.fromEntity(mission);
    }

    private void requireAssignedOperation(RescueMission mission) {
        if (!isAdminAssignedOperation(mission)) {
            throw new AccessDeniedException("Only Admin-assigned rescue operations can be managed here");
        }
    }

    private boolean isAdminAssignedOperation(RescueMission mission) {
        if (mission.getTeam() == null || mission.getDisaster() == null || mission.getAssignedBy() == null) return false;
        return userRepository.findByUsername(mission.getAssignedBy())
                .map(user -> user.getRole() == Role.ADMIN)
                .orElse(false);
    }

    private void notifyRescueManagers(String title, String message) {
        userRepository.findByRole(Role.RESCUE_MANAGER).stream().filter(User::isActive)
                .forEach(user -> notificationService.createNotification(user.getId(), title, message, "INFO"));
    }

    private void notifyDestinationManagers(RescueMission mission, String title, String prefix) {
        if (mission.getDestinationHospital() != null) {
            String msg = prefix + mission.getDestinationHospital().getName() + ".";
            userRepository.findByRole(Role.HOSPITAL_MANAGER).stream().filter(User::isActive)
                    .forEach(u -> notificationService.createNotification(u.getId(), title, msg, "INFO"));
        } else if (mission.getDestinationShelter() != null) {
            String msg = prefix + mission.getDestinationShelter().getName() + ".";
            userRepository.findByRole(Role.SHELTER_MANAGER).stream().filter(User::isActive)
                    .forEach(u -> notificationService.createNotification(u.getId(), title, msg, "INFO"));
        }
    }

    @Transactional
    public void recordEvent(RescueMission mission, MissionEventType type, String message, String actor) {
        MissionEvent event = new MissionEvent();
        event.setMission(mission);
        event.setEventType(type);
        event.setMessage(message);
        event.setPerformedBy(actor != null ? actor : "system");
        event.setOccurredAt(LocalDateTime.now());
        eventRepository.save(event);
    }

    private RescueMission findMission(Long id) {
        return missionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Mission not found with id: " + id));
    }

    private String generateMissionCode() {
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        StringBuilder suffix = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            suffix.append(ALPHANUM.charAt(ThreadLocalRandom.current().nextInt(ALPHANUM.length())));
        }
        return "MSN-" + datePart + "-" + suffix;
    }
}
