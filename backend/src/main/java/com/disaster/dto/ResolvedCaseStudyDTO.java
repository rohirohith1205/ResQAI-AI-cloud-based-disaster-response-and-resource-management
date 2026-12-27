package com.disaster.dto;

import java.time.LocalDateTime;
import java.util.List;

public class ResolvedCaseStudyDTO {
    // Overview & Card fields
    private Long disasterId;
    private Long caseStudyId;
    private String title;
    private String disasterType;
    private String location;
    private LocalDateTime date;
    private int year;
    private String severity;
    private String status;
    private String description;
    private String imageUrl;
    private boolean published;

    // Response Timeline (null when unavailable)
    private LocalDateTime reportReceivedAt;
    private LocalDateTime rescueTeamsAssignedAt;
    private LocalDateTime rescueOperationStartedAt;
    private LocalDateTime arrivalAtDestinationAt;
    private LocalDateTime incidentResolvedAt;

    // Rescue Operations
    private List<String> teamsDeployed;
    private int operationsTotal;
    private int operationsCompleted;
    private List<OperationSummary> operations;
    private List<String> hospitalsInvolved;
    private List<String> sheltersInvolved;

    // Resource Utilization
    private List<ResourceUsage> resourcesRequested;
    private List<ResourceUsage> resourcesApprovedAndDistributed;
    private long totalQuantityRequested;
    private long totalQuantityDistributed;

    // Admin Insights (optional; null unless manually entered)
    private String responseStrategy;
    private String challengesFaced;
    private String solutionsImplemented;
    private String recommendations;
    private String lessonsLearned;

    public static class OperationSummary {
        private String missionCode;
        private String teamName;
        private String status;
        private String destination;
        private LocalDateTime completedAt;

        public OperationSummary() {}
        public OperationSummary(String missionCode, String teamName, String status, String destination, LocalDateTime completedAt) {
            this.missionCode = missionCode;
            this.teamName = teamName;
            this.status = status;
            this.destination = destination;
            this.completedAt = completedAt;
        }
        public String getMissionCode() { return missionCode; }
        public void setMissionCode(String missionCode) { this.missionCode = missionCode; }
        public String getTeamName() { return teamName; }
        public void setTeamName(String teamName) { this.teamName = teamName; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getDestination() { return destination; }
        public void setDestination(String destination) { this.destination = destination; }
        public LocalDateTime getCompletedAt() { return completedAt; }
        public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
    }

    public static class ResourceUsage {
        private String resourceName;
        private long quantity;
        private String unit;
        private String status;
        private String source;

        public ResourceUsage() {}
        public ResourceUsage(String resourceName, long quantity, String unit, String status, String source) {
            this.resourceName = resourceName;
            this.quantity = quantity;
            this.unit = unit;
            this.status = status;
            this.source = source;
        }
        public String getResourceName() { return resourceName; }
        public void setResourceName(String resourceName) { this.resourceName = resourceName; }
        public long getQuantity() { return quantity; }
        public void setQuantity(long quantity) { this.quantity = quantity; }
        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getSource() { return source; }
        public void setSource(String source) { this.source = source; }
    }

    public Long getDisasterId() { return disasterId; }
    public void setDisasterId(Long disasterId) { this.disasterId = disasterId; }
    public Long getCaseStudyId() { return caseStudyId; }
    public void setCaseStudyId(Long caseStudyId) { this.caseStudyId = caseStudyId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDisasterType() { return disasterType; }
    public void setDisasterType(String disasterType) { this.disasterType = disasterType; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public LocalDateTime getDate() { return date; }
    public void setDate(LocalDateTime date) { this.date = date; }
    public int getYear() { return year; }
    public void setYear(int year) { this.year = year; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public LocalDateTime getReportReceivedAt() { return reportReceivedAt; }
    public void setReportReceivedAt(LocalDateTime reportReceivedAt) { this.reportReceivedAt = reportReceivedAt; }
    public LocalDateTime getRescueTeamsAssignedAt() { return rescueTeamsAssignedAt; }
    public void setRescueTeamsAssignedAt(LocalDateTime rescueTeamsAssignedAt) { this.rescueTeamsAssignedAt = rescueTeamsAssignedAt; }
    public LocalDateTime getRescueOperationStartedAt() { return rescueOperationStartedAt; }
    public void setRescueOperationStartedAt(LocalDateTime rescueOperationStartedAt) { this.rescueOperationStartedAt = rescueOperationStartedAt; }
    public LocalDateTime getArrivalAtDestinationAt() { return arrivalAtDestinationAt; }
    public void setArrivalAtDestinationAt(LocalDateTime arrivalAtDestinationAt) { this.arrivalAtDestinationAt = arrivalAtDestinationAt; }
    public LocalDateTime getIncidentResolvedAt() { return incidentResolvedAt; }
    public void setIncidentResolvedAt(LocalDateTime incidentResolvedAt) { this.incidentResolvedAt = incidentResolvedAt; }
    public List<String> getTeamsDeployed() { return teamsDeployed; }
    public void setTeamsDeployed(List<String> teamsDeployed) { this.teamsDeployed = teamsDeployed; }
    public int getOperationsTotal() { return operationsTotal; }
    public void setOperationsTotal(int operationsTotal) { this.operationsTotal = operationsTotal; }
    public int getOperationsCompleted() { return operationsCompleted; }
    public void setOperationsCompleted(int operationsCompleted) { this.operationsCompleted = operationsCompleted; }
    public List<OperationSummary> getOperations() { return operations; }
    public void setOperations(List<OperationSummary> operations) { this.operations = operations; }
    public List<String> getHospitalsInvolved() { return hospitalsInvolved; }
    public void setHospitalsInvolved(List<String> hospitalsInvolved) { this.hospitalsInvolved = hospitalsInvolved; }
    public List<String> getSheltersInvolved() { return sheltersInvolved; }
    public void setSheltersInvolved(List<String> sheltersInvolved) { this.sheltersInvolved = sheltersInvolved; }
    public List<ResourceUsage> getResourcesRequested() { return resourcesRequested; }
    public void setResourcesRequested(List<ResourceUsage> resourcesRequested) { this.resourcesRequested = resourcesRequested; }
    public List<ResourceUsage> getResourcesApprovedAndDistributed() { return resourcesApprovedAndDistributed; }
    public void setResourcesApprovedAndDistributed(List<ResourceUsage> resourcesApprovedAndDistributed) { this.resourcesApprovedAndDistributed = resourcesApprovedAndDistributed; }
    public long getTotalQuantityRequested() { return totalQuantityRequested; }
    public void setTotalQuantityRequested(long totalQuantityRequested) { this.totalQuantityRequested = totalQuantityRequested; }
    public long getTotalQuantityDistributed() { return totalQuantityDistributed; }
    public void setTotalQuantityDistributed(long totalQuantityDistributed) { this.totalQuantityDistributed = totalQuantityDistributed; }
    public String getResponseStrategy() { return responseStrategy; }
    public void setResponseStrategy(String responseStrategy) { this.responseStrategy = responseStrategy; }
    public String getChallengesFaced() { return challengesFaced; }
    public void setChallengesFaced(String challengesFaced) { this.challengesFaced = challengesFaced; }
    public String getSolutionsImplemented() { return solutionsImplemented; }
    public void setSolutionsImplemented(String solutionsImplemented) { this.solutionsImplemented = solutionsImplemented; }
    public String getRecommendations() { return recommendations; }
    public void setRecommendations(String recommendations) { this.recommendations = recommendations; }
    public String getLessonsLearned() { return lessonsLearned; }
    public void setLessonsLearned(String lessonsLearned) { this.lessonsLearned = lessonsLearned; }
}
