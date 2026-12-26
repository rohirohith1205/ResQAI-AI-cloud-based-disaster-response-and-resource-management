package com.disaster.service;

import com.disaster.dto.AnalyticsDTO;
import com.disaster.entity.Disaster;
import com.disaster.entity.DisasterStatus;
import com.disaster.entity.Resource;
import com.disaster.entity.StatusTimeline;
import com.disaster.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AnalyticsService {
    private final DisasterRepository disasterRepository;
    private final HospitalRepository hospitalRepository;
    private final ShelterRepository shelterRepository;
    private final VolunteerRepository volunteerRepository;
    private final ResourceRepository resourceRepository;
    private final StatusTimelineRepository timelineRepository;

    public AnalyticsService(DisasterRepository disasterRepository, HospitalRepository hospitalRepository,
                            ShelterRepository shelterRepository, VolunteerRepository volunteerRepository,
                            ResourceRepository resourceRepository,
                            StatusTimelineRepository timelineRepository) {
        this.disasterRepository = disasterRepository;
        this.hospitalRepository = hospitalRepository;
        this.shelterRepository = shelterRepository;
        this.volunteerRepository = volunteerRepository;
        this.resourceRepository = resourceRepository;
        this.timelineRepository = timelineRepository;
    }

    // Single-query timeline map to avoid N+1 per disaster
    private Map<Long, List<StatusTimeline>> buildTimelineMap() {
        List<StatusTimeline> all = timelineRepository.findAllOrderedByDisasterAndTime();
        Map<Long, List<StatusTimeline>> map = new HashMap<>();
        for (StatusTimeline t : all) {
            if (t.getDisaster() != null) {
                map.computeIfAbsent(t.getDisaster().getId(), k -> new ArrayList<>()).add(t);
            }
        }
        return map;
    }

    @Transactional(readOnly = true)
    public AnalyticsDTO getAnalytics() {
        AnalyticsDTO dto = new AnalyticsDTO();
        List<Disaster> allDisasters = disasterRepository.findAll();

        dto.setTotalDisasters(allDisasters.size());
        dto.setTotalHospitals(hospitalRepository.count());
        dto.setTotalShelters(shelterRepository.count());
        dto.setTotalVolunteers(volunteerRepository.count());
        dto.setTotalResources(resourceRepository.count());

        Map<String, Long> byMonth = new TreeMap<>();
        Map<String, Long> byType = new HashMap<>();
        Map<String, Long> bySeverity = new HashMap<>();
        Map<String, Long> byStatus = new HashMap<>();

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM");

        for (Disaster d : allDisasters) {
            if (d.getDate() == null) continue;
            String month = d.getDate().format(fmt);
            byMonth.merge(month, 1L, Long::sum);
            byType.merge(d.getDisasterType(), 1L, Long::sum);
            bySeverity.merge(d.getSeverity(), 1L, Long::sum);
            byStatus.merge(d.getStatus().name(), 1L, Long::sum);
        }

        dto.setDisastersByMonth(byMonth);
        dto.setDisastersByType(byType);
        dto.setDisastersBySeverity(bySeverity);
        dto.setDisastersByStatus(byStatus);

        // Load all timelines in one query — avoids N+1
        Map<Long, List<StatusTimeline>> timelineMap = buildTimelineMap();
        dto.setAverageResponseTimeHours(averageResponseTimeHours(allDisasters, timelineMap));
        dto.setAverageResolutionTimeHours(averageResolutionTimeHours(allDisasters, timelineMap));

        // Resource utilization: single findAll()
        List<Resource> resources = resourceRepository.findAll();
        dto.setResourceUtilizationPercent(resourceUtilizationPercent(resources));

        // Volunteer activity: use count() instead of findAll().size()
        long totalVol = volunteerRepository.count();
        long availableVol = volunteerRepository.countByAvailableTrue();
        dto.setVolunteerActivityPercent(totalVol > 0 ? Math.min(100, (totalVol - availableVol) * 100L / totalVol) : 0);

        // Hospital / shelter occupancy: single findAll() each
        List<com.disaster.entity.Hospital> hospitals = hospitalRepository.findAll();
        double hospitalOcc = hospitals.stream()
            .mapToInt(h -> {
                int cap = h.getAvailableBeds() + h.getIcuBeds();
                return cap > 0 ? Math.min(100, h.getIcuBeds() * 100 / cap) : 0;
            }).average().orElse(0);
        dto.setHospitalOccupancyPercent(Math.round(hospitalOcc));

        List<com.disaster.entity.Shelter> shelters = shelterRepository.findAll();
        double shelterOcc = shelters.stream()
            .mapToInt(s -> s.getCapacity() > 0 ? (s.getOccupancy() * 100 / s.getCapacity()) : 0)
            .average().orElse(0);
        dto.setShelterOccupancyPercent(Math.round(shelterOcc));

        return dto;
    }

    private double averageResponseTimeHours(List<Disaster> disasters, Map<Long, List<StatusTimeline>> timelineMap) {
        long total = 0, count = 0;
        for (Disaster d : disasters) {
            if (d.getDate() == null) continue;
            List<StatusTimeline> timelines = timelineMap.getOrDefault(d.getId(), Collections.emptyList());
            LocalDateTime respondedAt = timelines.stream()
                .filter(t -> t.getToStatus() != null && !DisasterStatus.PENDING.name().equals(t.getToStatus()))
                .map(StatusTimeline::getChangedAt).filter(Objects::nonNull).findFirst().orElse(null);
            if (respondedAt == null) continue;
            total += Math.max(0, Duration.between(d.getDate(), respondedAt).toMinutes());
            count++;
        }
        return count > 0 ? Math.round(total / (double) count) / 60.0 : 0;
    }

    private double averageResolutionTimeHours(List<Disaster> disasters, Map<Long, List<StatusTimeline>> timelineMap) {
        long total = 0, count = 0;
        for (Disaster d : disasters) {
            if (d.getDate() == null || d.getStatus() != DisasterStatus.RESOLVED) continue;
            List<StatusTimeline> timelines = timelineMap.getOrDefault(d.getId(), Collections.emptyList());
            LocalDateTime resolvedAt = timelines.stream()
                .filter(t -> DisasterStatus.RESOLVED.name().equals(t.getToStatus()))
                .map(StatusTimeline::getChangedAt).filter(Objects::nonNull).findFirst().orElse(null);
            if (resolvedAt == null) continue;
            total += Math.max(0, Duration.between(d.getDate(), resolvedAt).toMinutes());
            count++;
        }
        return count > 0 ? Math.round(total / (double) count) / 60.0 : 0;
    }

    private long resourceUtilizationPercent(List<Resource> resources) {
        if (resources.isEmpty()) return 0;
        int total = resources.stream().mapToInt(Resource::getTotalQuantity).sum();
        if (total <= 0) return 0;
        int utilized = resources.stream()
                .mapToInt(r -> Math.max(0, r.getTotalQuantity() - r.getQuantity())).sum();
        return Math.min(100, utilized * 100L / total);
    }
}
