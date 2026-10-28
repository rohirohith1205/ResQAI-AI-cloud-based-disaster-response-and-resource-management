package com.disaster.dto.ai;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class GeminiSeverityAssessment {
    private String severity;
    private String summary;
    private List<String> secondaryRisks = new ArrayList<>();
    private List<String> evacuationGuidance = new ArrayList<>();
    private Integer casualtyEstimateLow;
    private Integer casualtyEstimateHigh;
    private String disclaimer = "AI-generated advisory only. Verify on the ground; do not treat casualty estimates as confirmed counts.";
    private Instant generatedAt;

    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public List<String> getSecondaryRisks() { return secondaryRisks; }
    public void setSecondaryRisks(List<String> secondaryRisks) { this.secondaryRisks = secondaryRisks; }
    public List<String> getEvacuationGuidance() { return evacuationGuidance; }
    public void setEvacuationGuidance(List<String> evacuationGuidance) { this.evacuationGuidance = evacuationGuidance; }
    public Integer getCasualtyEstimateLow() { return casualtyEstimateLow; }
    public void setCasualtyEstimateLow(Integer casualtyEstimateLow) { this.casualtyEstimateLow = casualtyEstimateLow; }
    public Integer getCasualtyEstimateHigh() { return casualtyEstimateHigh; }
    public void setCasualtyEstimateHigh(Integer casualtyEstimateHigh) { this.casualtyEstimateHigh = casualtyEstimateHigh; }
    public String getDisclaimer() { return disclaimer; }
    public void setDisclaimer(String disclaimer) { this.disclaimer = disclaimer; }
    public Instant getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(Instant generatedAt) { this.generatedAt = generatedAt; }
}