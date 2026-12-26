package com.disaster.dto;

import com.disaster.entity.RescueMission;
import com.disaster.enums.MissionStatus;
import java.time.LocalDateTime;

public class RescueMissionDTO {
    private Long id;
    private String missionCode;
    private String title;
    private String missionType;
    private String description;
    private Long teamId;
    private String teamName;
    private Long disasterId;
    private String disasterName;
    private String disasterType;
    private String disasterLocation;
    private String disasterSeverity;
    private double disasterLatitude;
    private double disasterLongitude;
    private MissionStatus status;
    private String priority;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String assignedBy;
    private String instructions;
    private String dispatchPlan;
    private Long vehicleId;
    private String destinationType;
    private Long destinationId;
    private String destinationName;
    private String destinationAddress;
    private LocalDateTime acknowledgedAt;
    private String acknowledgedBy;
    private LocalDateTime rescueStartedAt;
    private LocalDateTime arrivalReportedAt;
    private String arrivalReportedBy;
    private LocalDateTime arrivalConfirmedAt;
    private String arrivalConfirmedBy;
    private boolean overrideUnavailable;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;
    private LocalDateTime cancelledAt;
    private String cancelledReason;

    public RescueMissionDTO() {}

    public static RescueMissionDTO fromEntity(RescueMission m) {
        RescueMissionDTO dto = new RescueMissionDTO();
        dto.setId(m.getId());
        dto.setMissionCode(m.getMissionCode());
        dto.setTitle(m.getTitle());
        dto.setMissionType(m.getMissionType());
        dto.setDescription(m.getDescription());
        if (m.getTeam() != null) {
            dto.setTeamId(m.getTeam().getId());
            dto.setTeamName(m.getTeam().getTeamName());
        }
        if (m.getDisaster() != null) {
            dto.setDisasterId(m.getDisaster().getId());
            dto.setDisasterName(m.getDisaster().getDisasterType() + " at " + m.getDisaster().getLocation());
            dto.setDisasterType(m.getDisaster().getDisasterType());
            dto.setDisasterLocation(m.getDisaster().getLocation());
            dto.setDisasterSeverity(m.getDisaster().getSeverity());
            dto.setDisasterLatitude(m.getDisaster().getLatitude());
            dto.setDisasterLongitude(m.getDisaster().getLongitude());
        }
        if (m.getVehicle() != null) dto.setVehicleId(m.getVehicle().getId());
        if (m.getDestinationHospital() != null) {
            dto.setDestinationType("HOSPITAL");
            dto.setDestinationId(m.getDestinationHospital().getId());
            dto.setDestinationName(m.getDestinationHospital().getName());
            dto.setDestinationAddress(m.getDestinationHospital().getAddress());
        } else if (m.getDestinationShelter() != null) {
            dto.setDestinationType("SHELTER");
            dto.setDestinationId(m.getDestinationShelter().getId());
            dto.setDestinationName(m.getDestinationShelter().getName());
            dto.setDestinationAddress(m.getDestinationShelter().getAddress());
        }
        dto.setStatus(m.getStatus());
        dto.setPriority(m.getPriority());
        dto.setStartTime(m.getStartTime());
        dto.setEndTime(m.getEndTime());
        dto.setAssignedBy(m.getAssignedBy());
        dto.setInstructions(m.getInstructions());
        dto.setDispatchPlan(m.getDispatchPlan());
        dto.setCreatedBy(m.getCreatedBy());
        dto.setCreatedAt(m.getCreatedAt());
        dto.setCompletedAt(m.getCompletedAt());
        dto.setAcknowledgedAt(m.getAcknowledgedAt());
        dto.setAcknowledgedBy(m.getAcknowledgedBy());
        dto.setRescueStartedAt(m.getRescueStartedAt());
        dto.setArrivalReportedAt(m.getArrivalReportedAt());
        dto.setArrivalReportedBy(m.getArrivalReportedBy());
        dto.setArrivalConfirmedAt(m.getArrivalConfirmedAt());
        dto.setArrivalConfirmedBy(m.getArrivalConfirmedBy());
        dto.setCancelledAt(m.getCancelledAt());
        dto.setCancelledReason(m.getCancelledReason());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMissionCode() { return missionCode; }
    public void setMissionCode(String missionCode) { this.missionCode = missionCode; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getMissionType() { return missionType; }
    public void setMissionType(String missionType) { this.missionType = missionType; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Long getTeamId() { return teamId; }
    public void setTeamId(Long teamId) { this.teamId = teamId; }
    public String getTeamName() { return teamName; }
    public void setTeamName(String teamName) { this.teamName = teamName; }
    public Long getDisasterId() { return disasterId; }
    public void setDisasterId(Long disasterId) { this.disasterId = disasterId; }
    public String getDisasterName() { return disasterName; }
    public void setDisasterName(String disasterName) { this.disasterName = disasterName; }
    public String getDisasterType() { return disasterType; }
    public void setDisasterType(String disasterType) { this.disasterType = disasterType; }
    public String getDisasterLocation() { return disasterLocation; }
    public void setDisasterLocation(String disasterLocation) { this.disasterLocation = disasterLocation; }
    public String getDisasterSeverity() { return disasterSeverity; }
    public void setDisasterSeverity(String disasterSeverity) { this.disasterSeverity = disasterSeverity; }
    public double getDisasterLatitude() { return disasterLatitude; }
    public void setDisasterLatitude(double disasterLatitude) { this.disasterLatitude = disasterLatitude; }
    public double getDisasterLongitude() { return disasterLongitude; }
    public void setDisasterLongitude(double disasterLongitude) { this.disasterLongitude = disasterLongitude; }
    public MissionStatus getStatus() { return status; }
    public void setStatus(MissionStatus status) { this.status = status; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }
    public LocalDateTime getEndTime() { return endTime; }
    public void setEndTime(LocalDateTime endTime) { this.endTime = endTime; }
    public String getAssignedBy() { return assignedBy; }
    public void setAssignedBy(String assignedBy) { this.assignedBy = assignedBy; }
    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }
    public String getDispatchPlan() { return dispatchPlan; }
    public void setDispatchPlan(String dispatchPlan) { this.dispatchPlan = dispatchPlan; }
    public Long getVehicleId() { return vehicleId; }
    public void setVehicleId(Long vehicleId) { this.vehicleId = vehicleId; }
    public String getDestinationType() { return destinationType; }
    public void setDestinationType(String destinationType) { this.destinationType = destinationType; }
    public Long getDestinationId() { return destinationId; }
    public void setDestinationId(Long destinationId) { this.destinationId = destinationId; }
    public String getDestinationName() { return destinationName; }
    public void setDestinationName(String destinationName) { this.destinationName = destinationName; }
    public String getDestinationAddress() { return destinationAddress; }
    public void setDestinationAddress(String destinationAddress) { this.destinationAddress = destinationAddress; }
    public LocalDateTime getAcknowledgedAt() { return acknowledgedAt; }
    public void setAcknowledgedAt(LocalDateTime acknowledgedAt) { this.acknowledgedAt = acknowledgedAt; }
    public String getAcknowledgedBy() { return acknowledgedBy; }
    public void setAcknowledgedBy(String acknowledgedBy) { this.acknowledgedBy = acknowledgedBy; }
    public LocalDateTime getRescueStartedAt() { return rescueStartedAt; }
    public void setRescueStartedAt(LocalDateTime rescueStartedAt) { this.rescueStartedAt = rescueStartedAt; }
    public LocalDateTime getArrivalReportedAt() { return arrivalReportedAt; }
    public void setArrivalReportedAt(LocalDateTime arrivalReportedAt) { this.arrivalReportedAt = arrivalReportedAt; }
    public String getArrivalReportedBy() { return arrivalReportedBy; }
    public void setArrivalReportedBy(String arrivalReportedBy) { this.arrivalReportedBy = arrivalReportedBy; }
    public LocalDateTime getArrivalConfirmedAt() { return arrivalConfirmedAt; }
    public void setArrivalConfirmedAt(LocalDateTime arrivalConfirmedAt) { this.arrivalConfirmedAt = arrivalConfirmedAt; }
    public String getArrivalConfirmedBy() { return arrivalConfirmedBy; }
    public void setArrivalConfirmedBy(String arrivalConfirmedBy) { this.arrivalConfirmedBy = arrivalConfirmedBy; }
    public boolean isOverrideUnavailable() { return overrideUnavailable; }
    public void setOverrideUnavailable(boolean overrideUnavailable) { this.overrideUnavailable = overrideUnavailable; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
    public LocalDateTime getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(LocalDateTime cancelledAt) { this.cancelledAt = cancelledAt; }
    public String getCancelledReason() { return cancelledReason; }
    public void setCancelledReason(String cancelledReason) { this.cancelledReason = cancelledReason; }
}
