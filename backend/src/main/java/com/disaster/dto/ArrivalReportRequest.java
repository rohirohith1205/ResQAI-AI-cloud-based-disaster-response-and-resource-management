package com.disaster.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public class ArrivalReportRequest {
    @NotNull
    private LocalDateTime arrivedAt;

    public LocalDateTime getArrivedAt() { return arrivedAt; }
    public void setArrivedAt(LocalDateTime arrivedAt) { this.arrivedAt = arrivedAt; }
}
