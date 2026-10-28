package com.disaster.dto;

public class WarehouseStatsDTO {
    private long totalWarehouses;
    private long activeWarehouses;
    private long lowStockWarehouses;

    public WarehouseStatsDTO() {}

    public WarehouseStatsDTO(long totalWarehouses, long activeWarehouses, long lowStockWarehouses) {
        this.totalWarehouses = totalWarehouses;
        this.activeWarehouses = activeWarehouses;
        this.lowStockWarehouses = lowStockWarehouses;
    }

    public long getTotalWarehouses() { return totalWarehouses; }
    public void setTotalWarehouses(long totalWarehouses) { this.totalWarehouses = totalWarehouses; }

    public long getActiveWarehouses() { return activeWarehouses; }
    public void setActiveWarehouses(long activeWarehouses) { this.activeWarehouses = activeWarehouses; }

    public long getLowStockWarehouses() { return lowStockWarehouses; }
    public void setLowStockWarehouses(long lowStockWarehouses) { this.lowStockWarehouses = lowStockWarehouses; }
}
