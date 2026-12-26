package com.disaster.dto;

import com.disaster.entity.ResourceRequest;
import com.disaster.enums.ResourceRequestStatus;
import java.time.LocalDateTime;

public class ResourceRequestDTO {
    private Long id;
    private Long missionId;
    private String missionCode;
    private Long resourceId;
    private String resourceName;
    private String resourceCategory;
    private String unit;
    private Long requestedById;
    private String requestedBy;
    private Long warehouseId;
    private String warehouseName;
    private long quantity;
    private String priority;
    private String deliveryLocation;
    private String description;
    private ResourceRequestStatus status;
    private LocalDateTime requestedAt;
    private LocalDateTime updatedAt;
    private String decidedBy;
    private String decisionNote;
    private LocalDateTime dispatchedAt;
    private LocalDateTime deliveredAt;
    private Long approvedQuantity;
    private String dispatchNotes;
    private String trackingNumber;

    public static ResourceRequestDTO fromEntity(ResourceRequest request) {
        if (request == null) {
            return null;
        }
        ResourceRequestDTO dto = new ResourceRequestDTO();
        dto.setId(request.getId());
        if (request.getMission() != null) {
            dto.setMissionId(request.getMission().getId());
            dto.setMissionCode(request.getMission().getMissionCode());
        } else {
            dto.setMissionId(null);
            dto.setMissionCode("OP-GEN");
        }
        if (request.getResource() != null) {
            dto.setResourceId(request.getResource().getId());
            dto.setResourceName(request.getResource().getName());
            dto.setResourceCategory(request.getResource().getCategory());
            dto.setUnit(request.getResource().getUnit());
        } else {
            dto.setResourceId(null);
            dto.setResourceName("Unknown Resource");
            dto.setResourceCategory("GENERAL");
            dto.setUnit("units");
        }
        if (request.getRequestedBy() != null) {
            dto.setRequestedById(request.getRequestedBy().getId());
            dto.setRequestedBy(request.getRequestedBy().getUsername());
        } else {
            dto.setRequestedById(null);
            dto.setRequestedBy("Rescue Manager");
        }
        if (request.getWarehouse() != null) {
            dto.setWarehouseId(request.getWarehouse().getId());
            dto.setWarehouseName(request.getWarehouse().getName());
        }
        dto.setQuantity(request.getQuantity());
        dto.setPriority(request.getPriority());
        dto.setDeliveryLocation(request.getDeliveryLocation());
        dto.setDescription(request.getDescription());
        dto.setStatus(request.getStatus());
        dto.setRequestedAt(request.getRequestedAt());
        dto.setUpdatedAt(request.getUpdatedAt());
        dto.setDecidedBy(request.getDecidedBy());
        dto.setDecisionNote(request.getDecisionNote());
        dto.setDispatchedAt(request.getDispatchedAt());
        dto.setDeliveredAt(request.getDeliveredAt());
        dto.setApprovedQuantity(request.getApprovedQuantity());
        dto.setDispatchNotes(request.getDispatchNotes());
        dto.setTrackingNumber(request.getTrackingNumber());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getMissionId() { return missionId; }
    public void setMissionId(Long missionId) { this.missionId = missionId; }
    public String getMissionCode() { return missionCode; }
    public void setMissionCode(String missionCode) { this.missionCode = missionCode; }
    public Long getResourceId() { return resourceId; }
    public void setResourceId(Long resourceId) { this.resourceId = resourceId; }
    public String getResourceName() { return resourceName; }
    public void setResourceName(String resourceName) { this.resourceName = resourceName; }
    public String getResourceCategory() { return resourceCategory; }
    public void setResourceCategory(String resourceCategory) { this.resourceCategory = resourceCategory; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public Long getRequestedById() { return requestedById; }
    public void setRequestedById(Long requestedById) { this.requestedById = requestedById; }
    public String getRequestedBy() { return requestedBy; }
    public void setRequestedBy(String requestedBy) { this.requestedBy = requestedBy; }
    public Long getWarehouseId() { return warehouseId; }
    public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }
    public String getWarehouseName() { return warehouseName; }
    public void setWarehouseName(String warehouseName) { this.warehouseName = warehouseName; }
    public long getQuantity() { return quantity; }
    public void setQuantity(long quantity) { this.quantity = quantity; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getDeliveryLocation() { return deliveryLocation; }
    public void setDeliveryLocation(String deliveryLocation) { this.deliveryLocation = deliveryLocation; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public ResourceRequestStatus getStatus() { return status; }
    public void setStatus(ResourceRequestStatus status) { this.status = status; }
    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public String getDecidedBy() { return decidedBy; }
    public void setDecidedBy(String decidedBy) { this.decidedBy = decidedBy; }
    public String getDecisionNote() { return decisionNote; }
    public void setDecisionNote(String decisionNote) { this.decisionNote = decisionNote; }
    public LocalDateTime getDispatchedAt() { return dispatchedAt; }
    public void setDispatchedAt(LocalDateTime dispatchedAt) { this.dispatchedAt = dispatchedAt; }
    public LocalDateTime getDeliveredAt() { return deliveredAt; }
    public void setDeliveredAt(LocalDateTime deliveredAt) { this.deliveredAt = deliveredAt; }
    public Long getApprovedQuantity() { return approvedQuantity; }
    public void setApprovedQuantity(Long approvedQuantity) { this.approvedQuantity = approvedQuantity; }
    public String getDispatchNotes() { return dispatchNotes; }
    public void setDispatchNotes(String dispatchNotes) { this.dispatchNotes = dispatchNotes; }
    public String getTrackingNumber() { return trackingNumber; }
    public void setTrackingNumber(String trackingNumber) { this.trackingNumber = trackingNumber; }
}
