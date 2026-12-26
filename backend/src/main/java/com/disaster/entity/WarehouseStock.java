package com.disaster.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "warehouse_stock")
public class WarehouseStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "warehouse_id", nullable = false)
    private Warehouse warehouse;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "resource_id", nullable = false)
    private ResourceCatalog resource;

    private long totalQuantity;
    private long reservedQuantity;
    private long assignedQuantity;
    private long availableQuantity;
    private long minStockLevel = 50;
    private LocalDateTime lastUpdated;

    public WarehouseStock() {}

    public WarehouseStock(Long id, Warehouse warehouse, ResourceCatalog resource,
                          long totalQuantity, long reservedQuantity,
                          long assignedQuantity, long availableQuantity,
                          LocalDateTime lastUpdated) {
        this.id = id;
        this.warehouse = warehouse;
        this.resource = resource;
        this.totalQuantity = totalQuantity;
        this.reservedQuantity = reservedQuantity;
        this.assignedQuantity = assignedQuantity;
        this.availableQuantity = availableQuantity;
        this.minStockLevel = 50;
        this.lastUpdated = lastUpdated;
    }

    public WarehouseStock(Long id, Warehouse warehouse, ResourceCatalog resource,
                          long totalQuantity, long reservedQuantity,
                          long assignedQuantity, long availableQuantity,
                          long minStockLevel, LocalDateTime lastUpdated) {
        this.id = id;
        this.warehouse = warehouse;
        this.resource = resource;
        this.totalQuantity = totalQuantity;
        this.reservedQuantity = reservedQuantity;
        this.assignedQuantity = assignedQuantity;
        this.availableQuantity = availableQuantity;
        this.minStockLevel = minStockLevel;
        this.lastUpdated = lastUpdated;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Warehouse getWarehouse() { return warehouse; }
    public void setWarehouse(Warehouse warehouse) { this.warehouse = warehouse; }

    public ResourceCatalog getResource() { return resource; }
    public void setResource(ResourceCatalog resource) { this.resource = resource; }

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

    public boolean isLowStock() {
        if (totalQuantity <= 0) return false;
        if (availableQuantity <= minStockLevel) return true;
        return ((double) availableQuantity / totalQuantity) <= 0.15;
    }
}
