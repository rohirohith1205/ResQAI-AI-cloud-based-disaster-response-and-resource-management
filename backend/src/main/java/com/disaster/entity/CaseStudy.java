package com.disaster.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "case_studies")
public class CaseStudy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    private String disasterType;

    private String location;

    @Column(name = "disaster_year")
    private int disasterYear;

    private String severity;

    private String description;

    @Column(length = 2000)
    private String lessonsLearned;

    private double estimatedDamage;

    private int affectedPopulation;

    private double resourcesUsed;

    private double responseTimeHours;

    private double recoveryTimeDays;

    @Column(length = 4000)
    private String recommendations;

    @Column(name = "disaster_id", unique = true)
    private Long disasterId;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "response_strategy", length = 4000)
    private String responseStrategy;

    @Column(name = "challenges_faced", length = 4000)
    private String challengesFaced;

    @Column(name = "solutions_implemented", length = 4000)
    private String solutionsImplemented;

    @Column(nullable = false)
    private boolean published = true;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    public CaseStudy() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDisasterType() { return disasterType; }
    public void setDisasterType(String disasterType) { this.disasterType = disasterType; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public int getDisasterYear() { return disasterYear; }
    public void setDisasterYear(int disasterYear) { this.disasterYear = disasterYear; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getLessonsLearned() { return lessonsLearned; }
    public void setLessonsLearned(String lessonsLearned) { this.lessonsLearned = lessonsLearned; }
    public double getEstimatedDamage() { return estimatedDamage; }
    public void setEstimatedDamage(double estimatedDamage) { this.estimatedDamage = estimatedDamage; }
    public int getAffectedPopulation() { return affectedPopulation; }
    public void setAffectedPopulation(int affectedPopulation) { this.affectedPopulation = affectedPopulation; }
    public double getResourcesUsed() { return resourcesUsed; }
    public void setResourcesUsed(double resourcesUsed) { this.resourcesUsed = resourcesUsed; }
    public double getResponseTimeHours() { return responseTimeHours; }
    public void setResponseTimeHours(double responseTimeHours) { this.responseTimeHours = responseTimeHours; }
    public double getRecoveryTimeDays() { return recoveryTimeDays; }
    public void setRecoveryTimeDays(double recoveryTimeDays) { this.recoveryTimeDays = recoveryTimeDays; }
    public String getRecommendations() { return recommendations; }
    public void setRecommendations(String recommendations) { this.recommendations = recommendations; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public Long getDisasterId() { return disasterId; }
    public void setDisasterId(Long disasterId) { this.disasterId = disasterId; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getResponseStrategy() { return responseStrategy; }
    public void setResponseStrategy(String responseStrategy) { this.responseStrategy = responseStrategy; }
    public String getChallengesFaced() { return challengesFaced; }
    public void setChallengesFaced(String challengesFaced) { this.challengesFaced = challengesFaced; }
    public String getSolutionsImplemented() { return solutionsImplemented; }
    public void setSolutionsImplemented(String solutionsImplemented) { this.solutionsImplemented = solutionsImplemented; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
