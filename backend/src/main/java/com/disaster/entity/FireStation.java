package com.disaster.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "fire_stations")
public class FireStation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private Long cityId;
    private String city;
    private String state;
    private double latitude;
    private double longitude;
    private String address;
    private int fireEngines;
    private int availableFireEngines;
    private int personnelCount;

    @Column(length = 50)
    private String status = "OPERATIONAL";

    public FireStation() {}

    public FireStation(Long id, String name, Long cityId, String city, String state,
                       double latitude, double longitude, String address,
                       int fireEngines, int availableFireEngines, int personnelCount, String status) {
        this.id = id;
        this.name = name;
        this.cityId = cityId;
        this.city = city;
        this.state = state;
        this.latitude = latitude;
        this.longitude = longitude;
        this.address = address;
        this.fireEngines = fireEngines;
        this.availableFireEngines = availableFireEngines;
        this.personnelCount = personnelCount;
        this.status = status;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Long getCityId() { return cityId; }
    public void setCityId(Long cityId) { this.cityId = cityId; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public int getFireEngines() { return fireEngines; }
    public void setFireEngines(int fireEngines) { this.fireEngines = fireEngines; }

    public int getAvailableFireEngines() { return availableFireEngines; }
    public void setAvailableFireEngines(int availableFireEngines) { this.availableFireEngines = availableFireEngines; }

    public int getPersonnelCount() { return personnelCount; }
    public void setPersonnelCount(int personnelCount) { this.personnelCount = personnelCount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
