package com.disaster.dto;

public class FireStationStatsDTO {
    private long totalStations;
    private long totalFireEngines;
    private long availableFireEngines;
    private long unavailableStations;

    public FireStationStatsDTO() {}

    public FireStationStatsDTO(long totalStations, long totalFireEngines, long availableFireEngines, long unavailableStations) {
        this.totalStations = totalStations;
        this.totalFireEngines = totalFireEngines;
        this.availableFireEngines = availableFireEngines;
        this.unavailableStations = unavailableStations;
    }

    public long getTotalStations() { return totalStations; }
    public void setTotalStations(long totalStations) { this.totalStations = totalStations; }

    public long getTotalFireEngines() { return totalFireEngines; }
    public void setTotalFireEngines(long totalFireEngines) { this.totalFireEngines = totalFireEngines; }

    public long getAvailableFireEngines() { return availableFireEngines; }
    public void setAvailableFireEngines(long availableFireEngines) { this.availableFireEngines = availableFireEngines; }

    public long getUnavailableStations() { return unavailableStations; }
    public void setUnavailableStations(long unavailableStations) { this.unavailableStations = unavailableStations; }
}
