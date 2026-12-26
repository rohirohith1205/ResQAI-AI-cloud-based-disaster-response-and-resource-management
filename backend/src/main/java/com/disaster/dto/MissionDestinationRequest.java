package com.disaster.dto;

public class MissionDestinationRequest {
    private String type;
    private Long id;
    private String dispatchPlan;

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getDispatchPlan() { return dispatchPlan; }
    public void setDispatchPlan(String dispatchPlan) { this.dispatchPlan = dispatchPlan; }
}
