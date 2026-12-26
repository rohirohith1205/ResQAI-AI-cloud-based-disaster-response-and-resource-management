package com.disaster.dto;

import com.disaster.entity.Volunteer;
import com.fasterxml.jackson.annotation.JsonSetter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class VolunteerDTO {
    private Long id;
    private String volunteerId;
    private String name;
    private Integer age;
    private String gender;
    private String specialization;
    private List<String> skills = new ArrayList<>();
    private String experience;
    private String availability = "Available";
    private String status = "Active";

    private String email;
    private String phone;
    private boolean available = true;
    private Long assignedDisasterId;
    private String assignedDisasterName;
    private boolean attended;
    private double latitude;
    private double longitude;

    public VolunteerDTO() {}

    public static VolunteerDTO fromEntity(Volunteer v) {
        if (v == null) return null;
        VolunteerDTO dto = new VolunteerDTO();
        dto.setId(v.getId());
        dto.setVolunteerId(v.getVolunteerId() != null ? v.getVolunteerId() : ("VOL" + String.format("%03d", v.getId())));
        dto.setName(v.getName());
        dto.setAge(v.getAge());
        dto.setGender(v.getGender());
        dto.setSpecialization(v.getSpecialization());

        if (v.getSkills() != null && !v.getSkills().isBlank()) {
            dto.setSkills(Arrays.stream(v.getSkills().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList());
        } else {
            dto.setSkills(Collections.emptyList());
        }

        dto.setExperience(v.getExperience());
        dto.setAvailability(v.getAvailability() != null ? v.getAvailability() : (v.isAvailable() ? "Available" : "Unavailable"));
        dto.setStatus(v.getStatus() != null ? v.getStatus() : "Active");

        dto.setEmail(v.getEmail());
        dto.setPhone(v.getPhone());
        dto.setAvailable(v.isAvailable());
        dto.setAttended(v.isAttended());
        dto.setLatitude(v.getLatitude());
        dto.setLongitude(v.getLongitude());

        if (v.getAssignedDisaster() != null) {
            dto.setAssignedDisasterId(v.getAssignedDisaster().getId());
            dto.setAssignedDisasterName(v.getAssignedDisaster().getDisasterType());
        }
        return dto;
    }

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

    public List<String> getSkills() { return skills != null ? skills : Collections.emptyList(); }

    public String getSkillsAsString() {
        if (skills == null || skills.isEmpty()) return "";
        return String.join(", ", skills);
    }

    @JsonSetter("skills")
    public void setSkills(Object skillsObj) {
        if (skillsObj == null) {
            this.skills = new ArrayList<>();
        } else if (skillsObj instanceof List<?> list) {
            this.skills = list.stream().map(Object::toString).toList();
        } else if (skillsObj instanceof String str) {
            this.skills = Arrays.stream(str.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
        }
    }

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

    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) {
        this.available = available;
        this.availability = available ? "Available" : "Unavailable";
    }

    public Long getAssignedDisasterId() { return assignedDisasterId; }
    public void setAssignedDisasterId(Long assignedDisasterId) { this.assignedDisasterId = assignedDisasterId; }

    public String getAssignedDisasterName() { return assignedDisasterName; }
    public void setAssignedDisasterName(String assignedDisasterName) { this.assignedDisasterName = assignedDisasterName; }

    public boolean isAttended() { return attended; }
    public void setAttended(boolean attended) { this.attended = attended; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
}
