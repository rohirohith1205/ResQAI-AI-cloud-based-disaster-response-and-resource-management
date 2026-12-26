package com.disaster.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "volunteers")
public class Volunteer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "volunteer_id", unique = true, length = 50)
    private String volunteerId;

    private String name;
    private Integer age;
    private String gender;
    private String specialization;
    private String experience;
    private String availability = "Available";
    private String status = "Active";

    private String email;
    private String phone;
    private String skills;
    private boolean available = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_disaster_id")
    private Disaster assignedDisaster;

    private boolean attended;
    private double latitude;
    private double longitude;

    public Volunteer() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getVolunteerId() { return volunteerId; }
    public void setVolunteerId(String volunteerId) { this.volunteerId = volunteerId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }

    public String getExperience() { return experience; }
    public void setExperience(String experience) { this.experience = experience; }

    public String getAvailability() {
        if (availability != null && !availability.isBlank()) {
            return availability;
        }
        return available ? "Available" : "Unavailable";
    }

    public void setAvailability(String availability) {
        this.availability = availability;
        this.available = !"Unavailable".equalsIgnoreCase(availability);
    }

    public String getStatus() { return status != null ? status : "Active"; }
    public void setStatus(String status) { this.status = status; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }

    public boolean isAvailable() {
        if (availability != null) {
            return !"Unavailable".equalsIgnoreCase(availability);
        }
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
        this.availability = available ? "Available" : "Unavailable";
    }

    public Disaster getAssignedDisaster() { return assignedDisaster; }
    public void setAssignedDisaster(Disaster assignedDisaster) { this.assignedDisaster = assignedDisaster; }

    public boolean isAttended() { return attended; }
    public void setAttended(boolean attended) { this.attended = attended; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
}
