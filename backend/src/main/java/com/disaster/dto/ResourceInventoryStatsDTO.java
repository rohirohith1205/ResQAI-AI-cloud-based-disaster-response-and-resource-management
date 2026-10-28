package com.disaster.dto;

import java.util.List;

public class ResourceInventoryStatsDTO {
    private long totalResourceTypes;
    private long totalWarehouses;
    private long lowStockCount;
    private List<ResourceSummaryDTO> resourceSummaries;

    public ResourceInventoryStatsDTO() {}

    public ResourceInventoryStatsDTO(long totalResourceTypes, long totalWarehouses, long lowStockCount, List<ResourceSummaryDTO> resourceSummaries) {
        this.totalResourceTypes = totalResourceTypes;
        this.totalWarehouses = totalWarehouses;
        this.lowStockCount = lowStockCount;
        this.resourceSummaries = resourceSummaries;
    }

    public long getTotalResourceTypes() { return totalResourceTypes; }
    public void setTotalResourceTypes(long totalResourceTypes) { this.totalResourceTypes = totalResourceTypes; }

    public long getTotalWarehouses() { return totalWarehouses; }
    public void setTotalWarehouses(long totalWarehouses) { this.totalWarehouses = totalWarehouses; }

    public long getLowStockCount() { return lowStockCount; }
    public void setLowStockCount(long lowStockCount) { this.lowStockCount = lowStockCount; }

    public List<ResourceSummaryDTO> getResourceSummaries() { return resourceSummaries; }
    public void setResourceSummaries(List<ResourceSummaryDTO> resourceSummaries) { this.resourceSummaries = resourceSummaries; }

    public static class ResourceSummaryDTO {
        private Long resourceId;
        private String resourceName;
        private String category;
        private String unit;
        private long totalQuantity;
        private long reservedQuantity;
        private long assignedQuantity;
        private long availableQuantity;
        private long lowStockCount;

        public ResourceSummaryDTO() {}

        public ResourceSummaryDTO(Long resourceId, String resourceName, String category, String unit,
                                  long totalQuantity, long reservedQuantity, long assignedQuantity,
                                  long availableQuantity, long lowStockCount) {
            this.resourceId = resourceId;
            this.resourceName = resourceName;
            this.category = category;
            this.unit = unit;
            this.totalQuantity = totalQuantity;
            this.reservedQuantity = reservedQuantity;
            this.assignedQuantity = assignedQuantity;
            this.availableQuantity = availableQuantity;
            this.lowStockCount = lowStockCount;
        }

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

        public long getLowStockCount() { return lowStockCount; }
        public void setLowStockCount(long lowStockCount) { this.lowStockCount = lowStockCount; }
    }
}
