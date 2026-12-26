package com.disaster.dto;

import com.disaster.entity.InventoryTransaction;
import java.time.LocalDateTime;

public class InventoryTransactionDTO {
    private Long id;
    private Long warehouseId;
    private String warehouseName;
    private Long resourceId;
    private String resourceName;
    private String unit;
    private String transactionType;
    private long quantity;
    private long previousQuantity;
    private long updatedQuantity;
    private String referenceType;
    private Long referenceId;
    private String performedBy;
    private String reason;
    private LocalDateTime createdAt;

    public static InventoryTransactionDTO fromEntity(InventoryTransaction t) {
        InventoryTransactionDTO dto = new InventoryTransactionDTO();
        dto.setId(t.getId());
        if (t.getWarehouse() != null) {
            dto.setWarehouseId(t.getWarehouse().getId());
            dto.setWarehouseName(t.getWarehouse().getName());
        }
        if (t.getResource() != null) {
            dto.setResourceId(t.getResource().getId());
            dto.setResourceName(t.getResource().getName());
            dto.setUnit(t.getResource().getUnit());
        }
        dto.setTransactionType(t.getTransactionType());
        dto.setQuantity(t.getQuantity());
        dto.setPreviousQuantity(t.getPreviousQuantity());
        dto.setUpdatedQuantity(t.getUpdatedQuantity());
        dto.setReferenceType(t.getReferenceType());
        dto.setReferenceId(t.getReferenceId());
        dto.setPerformedBy(t.getPerformedBy());
        dto.setReason(t.getReason());
        dto.setCreatedAt(t.getCreatedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getWarehouseId() { return warehouseId; }
    public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }

    public String getWarehouseName() { return warehouseName; }
    public void setWarehouseName(String warehouseName) { this.warehouseName = warehouseName; }

    public Long getResourceId() { return resourceId; }
    public void setResourceId(Long resourceId) { this.resourceId = resourceId; }

    public String getResourceName() { return resourceName; }
    public void setResourceName(String resourceName) { this.resourceName = resourceName; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public String getTransactionType() { return transactionType; }
    public void setTransactionType(String transactionType) { this.transactionType = transactionType; }

    public long getQuantity() { return quantity; }
    public void setQuantity(long quantity) { this.quantity = quantity; }

    public long getPreviousQuantity() { return previousQuantity; }
    public void setPreviousQuantity(long previousQuantity) { this.previousQuantity = previousQuantity; }

    public long getUpdatedQuantity() { return updatedQuantity; }
    public void setUpdatedQuantity(long updatedQuantity) { this.updatedQuantity = updatedQuantity; }

    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }

    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

