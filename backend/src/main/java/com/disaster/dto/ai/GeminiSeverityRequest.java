package com.disaster.dto.ai;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class GeminiSeverityRequest {
    @NotBlank
    @Size(max = 100)
    private String disasterType;

    @NotBlank
    @Size(max = 40)
    private String severity;

    @Size(max = 200)
    private String location;

    @Size(max = 4000)
    private String description;

    @DecimalMin("-90")
    @DecimalMax("90")
    private Double latitude;

    @DecimalMin("-180")
    @DecimalMax("180")
    private Double longitude;

    @DecimalMin("0")
    private Integer reportedCasualties;

    public String getDisasterType() { return disasterType; }
    public void setDisasterType(String disasterType) { this.disasterType = disasterType; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public Integer getReportedCasualties() { return reportedCasualties; }
    public void setReportedCasualties(Integer reportedCasualties) { this.reportedCasualties = reportedCasualties; }
}