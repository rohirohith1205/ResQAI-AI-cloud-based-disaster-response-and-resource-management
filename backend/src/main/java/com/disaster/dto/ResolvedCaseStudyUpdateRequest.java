package com.disaster.dto;

public class ResolvedCaseStudyUpdateRequest {
    private String title;
    private String description;
    private String imageUrl;
    private String responseStrategy;
    private String challengesFaced;
    private String solutionsImplemented;
    private String recommendations;
    private String lessonsLearned;
    private Boolean published;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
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
    public Boolean getPublished() { return published; }
    public void setPublished(Boolean published) { this.published = published; }
}
