package com.disaster.dto;

import java.time.LocalDateTime;

public class WarehouseStockDTO {
    private Long id;
    private Long warehouseId;
    private String warehouseName;
    private String city;
    private String state;
    private Long resourceId;
    private String resourceName;
    private String category;
    private String unit;
    private long totalQuantity;
    private long reservedQuantity;
    private long assignedQuantity;
    private long availableQuantity;
    private long minStockLevel;
    private LocalDateTime lastUpdated;
    private boolean lowStock;

    public WarehouseStockDTO() {}

    public WarehouseStockDTO(Long id, Long warehouseId, String warehouseName, String city, String state,
                             Long resourceId, String resourceName, String category, String unit,
                             long totalQuantity, long reservedQuantity, long assignedQuantity,
                             long availableQuantity, LocalDateTime lastUpdated, boolean lowStock) {
        this(id, warehouseId, warehouseName, city, state, resourceId, resourceName, category, unit,
             totalQuantity, reservedQuantity, assignedQuantity, availableQuantity, 50, lastUpdated, lowStock);
    }

    public WarehouseStockDTO(Long id, Long warehouseId, String warehouseName, String city, String state,
                             Long resourceId, String resourceName, String category, String unit,
                             long totalQuantity, long reservedQuantity, long assignedQuantity,
                             long availableQuantity, long minStockLevel, LocalDateTime lastUpdated, boolean lowStock) {
        this.id = id;
        this.warehouseId = warehouseId;
        this.warehouseName = warehouseName;
        this.city = city;
        this.state = state;
        this.resourceId = resourceId;
        this.resourceName = resourceName;
        this.category = category;
        this.unit = unit;
        this.totalQuantity = totalQuantity;
        this.reservedQuantity = reservedQuantity;
        this.assignedQuantity = assignedQuantity;
        this.availableQuantity = availableQuantity;
        this.minStockLevel = minStockLevel;
        this.lastUpdated = lastUpdated;
        this.lowStock = lowStock;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getWarehouseId() { return warehouseId; }
    public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }

    public String getWarehouseName() { return warehouseName; }
    public void setWarehouseName(String warehouseName) { this.warehouseName = warehouseName; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public Long getResourceId() { return resourceId; }
    public void setResourceId(Long resourceId) { this.resourceId = resourceId; }

    public String getResourceName() { return resourceName; }
    public void setResourceName(String resourceName) { this.resourceName = resourceName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public long getTotalQuantity() { return totalQuantity; }
    public void setTotalQuantity(long totalQuantity) { this.totalQuantity = totalQuantity; }

    public long getReservedQuantity() { return reservedQuantity; }
    public void setReservedQuantity(long reservedQuantity) { this.reservedQuantity = reservedQuantity; }

    public long getAssignedQuantity() { return assignedQuantity; }
    public void setAssignedQuantity(long assignedQuantity) { this.assignedQuantity = assignedQuantity; }

    public long getAvailableQuantity() { return availableQuantity; }
    public void setAvailableQuantity(long availableQuantity) { this.availableQuantity = availableQuantity; }

    public long getMinStockLevel() { return minStockLevel; }
    public void setMinStockLevel(long minStockLevel) { this.minStockLevel = minStockLevel; }

    public LocalDateTime getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(LocalDateTime lastUpdated) { this.lastUpdated = lastUpdated; }

    public boolean isLowStock() { return lowStock; }
    public void setLowStock(boolean lowStock) { this.lowStock = lowStock; }
}
