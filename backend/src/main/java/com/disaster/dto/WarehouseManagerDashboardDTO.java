package com.disaster.dto;

import java.util.List;

public class WarehouseManagerDashboardDTO {
    private long totalWarehouses;
    private long totalResources;
    private long availableStock;
    private long reservedStock;
    private long pendingResourceRequests;
    private long dispatchedResources;
    private long lowStockAlerts;
    private List<WarehouseStatsSummary> warehouseOverview;
    private List<ResourceRequestDTO> pendingRequests;
    private List<InventoryTransactionDTO> recentTransactions;
    private List<WarehouseStockDTO> lowStockItems;

    public static class WarehouseStatsSummary {
        private Long id;
        private String name;
        private String city;
        private String state;
        private String status;
        private long totalItems;
        private long availableItems;
        private long reservedItems;

        public WarehouseStatsSummary() {}

        public WarehouseStatsSummary(Long id, String name, String city, String state, String status,
                                     long totalItems, long availableItems, long reservedItems) {
            this.id = id;
            this.name = name;
            this.city = city;
            this.state = state;
            this.status = status;
            this.totalItems = totalItems;
            this.availableItems = availableItems;
            this.reservedItems = reservedItems;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCity() { return city; }
        public void setCity(String city) { this.city = city; }
        public String getState() { return state; }
        public void setState(String state) { this.state = state; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public long getTotalItems() { return totalItems; }
        public void setTotalItems(long totalItems) { this.totalItems = totalItems; }
        public long getAvailableItems() { return availableItems; }
        public void setAvailableItems(long availableItems) { this.availableItems = availableItems; }
        public long getReservedItems() { return reservedItems; }
        public void setReservedItems(long reservedItems) { this.reservedItems = reservedItems; }
    }

    public long getTotalWarehouses() { return totalWarehouses; }
    public void setTotalWarehouses(long totalWarehouses) { this.totalWarehouses = totalWarehouses; }
    public long getTotalResources() { return totalResources; }
    public void setTotalResources(long totalResources) { this.totalResources = totalResources; }
    public long getAvailableStock() { return availableStock; }
    public void setAvailableStock(long availableStock) { this.availableStock = availableStock; }
    public long getReservedStock() { return reservedStock; }
    public void setReservedStock(long reservedStock) { this.reservedStock = reservedStock; }
    public long getPendingResourceRequests() { return pendingResourceRequests; }
    public void setPendingResourceRequests(long pendingResourceRequests) { this.pendingResourceRequests = pendingResourceRequests; }
    public long getDispatchedResources() { return dispatchedResources; }
    public void setDispatchedResources(long dispatchedResources) { this.dispatchedResources = dispatchedResources; }
    public long getLowStockAlerts() { return lowStockAlerts; }
    public void setLowStockAlerts(long lowStockAlerts) { this.lowStockAlerts = lowStockAlerts; }
    public List<WarehouseStatsSummary> getWarehouseOverview() { return warehouseOverview; }
    public void setWarehouseOverview(List<WarehouseStatsSummary> warehouseOverview) { this.warehouseOverview = warehouseOverview; }
    public List<ResourceRequestDTO> getPendingRequests() { return pendingRequests; }
    public void setPendingRequests(List<ResourceRequestDTO> pendingRequests) { this.pendingRequests = pendingRequests; }
    public List<InventoryTransactionDTO> getRecentTransactions() { return recentTransactions; }
    public void setRecentTransactions(List<InventoryTransactionDTO> recentTransactions) { this.recentTransactions = recentTransactions; }
    public List<WarehouseStockDTO> getLowStockItems() { return lowStockItems; }
    public void setLowStockItems(List<WarehouseStockDTO> lowStockItems) { this.lowStockItems = lowStockItems; }
}

