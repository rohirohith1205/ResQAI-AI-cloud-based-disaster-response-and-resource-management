package com.disaster.service;

import com.disaster.dto.ResolvedCaseStudyDTO;
import com.disaster.dto.ResolvedCaseStudyUpdateRequest;
import com.disaster.entity.*;
import com.disaster.enums.MissionStatus;
import com.disaster.enums.ResourceRequestStatus;
import com.disaster.exception.ResourceNotFoundException;
import com.disaster.repository.*;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Historical Disaster Case Studies service.
 * Aggregates real records from resolved disasters, status timelines, rescue
 * missions, hospitals, shelters, and resource allocations without inventing data.
 */
@Service
@Transactional(readOnly = true)
public class ResolvedCaseStudyService {

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final DisasterRepository disasterRepository;
    private final CaseStudyRepository caseStudyRepository;
    private final StatusTimelineRepository timelineRepository;
    private final RescueMissionRepository missionRepository;
    private final ResourceRequestRepository resourceRequestRepository;
    private final ResourceRepository resourceRepository;

    public ResolvedCaseStudyService(DisasterRepository disasterRepository,
                                  CaseStudyRepository caseStudyRepository,
                                  StatusTimelineRepository timelineRepository,
                                  RescueMissionRepository missionRepository,
                                  ResourceRequestRepository resourceRequestRepository,
                                  ResourceRepository resourceRepository) {
        this.disasterRepository = disasterRepository;
        this.caseStudyRepository = caseStudyRepository;
        this.timelineRepository = timelineRepository;
        this.missionRepository = missionRepository;
        this.resourceRequestRepository = resourceRequestRepository;
        this.resourceRepository = resourceRepository;
    }

    public List<ResolvedCaseStudyDTO> listResolved(String search, String disasterType, String location,
                                                   Integer year, String severity, Boolean publishedOnly) {
        List<Disaster> resolved = disasterRepository.findByStatusInOrderByDateDesc(List.of(DisasterStatus.RESOLVED));
        if (resolved.isEmpty()) return List.of();

        List<Long> ids = resolved.stream().map(Disaster::getId).toList();
        Map<Long, CaseStudy> byDisasterId = new HashMap<>();
        for (CaseStudy cs : caseStudyRepository.findByDisasterIdIn(ids)) {
            if (cs.getDisasterId() != null) byDisasterId.put(cs.getDisasterId(), cs);
        }

        String qSearch = clean(search);
        String qType = clean(disasterType);
        String qLoc = clean(location);
        String qSev = clean(severity);

        List<ResolvedCaseStudyDTO> out = new ArrayList<>();
        for (Disaster d : resolved) {
            CaseStudy cs = byDisasterId.get(d.getId());
            boolean published = cs == null || cs.isPublished();
            if (Boolean.TRUE.equals(publishedOnly) && !published) continue;

            String title = (cs != null && cs.getTitle() != null && !cs.getTitle().isBlank())
                    ? cs.getTitle() : defaultTitle(d);
            int dYear = d.getDate() != null ? d.getDate().getYear() : 0;

            if (qType != null && (d.getDisasterType() == null || !d.getDisasterType().equalsIgnoreCase(qType))) continue;
            if (qSev != null && (d.getSeverity() == null || !d.getSeverity().equalsIgnoreCase(qSev))) continue;
            if (year != null && dYear != year) continue;
            if (qLoc != null && (d.getLocation() == null || !d.getLocation().toLowerCase().contains(qLoc))) continue;
            if (qSearch != null) {
                boolean matchTitle = title.toLowerCase().contains(qSearch);
                boolean matchType = d.getDisasterType() != null && d.getDisasterType().toLowerCase().contains(qSearch);
                boolean matchLoc = d.getLocation() != null && d.getLocation().toLowerCase().contains(qSearch);
                if (!matchTitle && !matchType && !matchLoc) continue;
            }

            ResolvedCaseStudyDTO dto = new ResolvedCaseStudyDTO();
            dto.setDisasterId(d.getId());
            dto.setCaseStudyId(cs != null ? cs.getId() : null);
            dto.setTitle(title);
            dto.setDisasterType(d.getDisasterType());
            dto.setLocation(d.getLocation());
            dto.setDate(d.getDate());
            dto.setYear(dYear);
            dto.setSeverity(d.getSeverity());
            dto.setStatus("RESOLVED");
            dto.setImageUrl(cs != null ? cs.getImageUrl() : null);
            dto.setPublished(published);
            out.add(dto);
        }
        return out;
    }

    public ResolvedCaseStudyDTO getDetail(Long disasterId) {
        Disaster d = disasterRepository.findById(disasterId)
                .orElseThrow(() -> new ResourceNotFoundException("Disaster not found: " + disasterId));
        if (d.getStatus() != DisasterStatus.RESOLVED) {
            throw new IllegalArgumentException("Case studies are only available for resolved disasters");
        }
        CaseStudy cs = caseStudyRepository.findByDisasterId(disasterId).orElse(null);

        ResolvedCaseStudyDTO dto = new ResolvedCaseStudyDTO();
        dto.setDisasterId(d.getId());
        dto.setCaseStudyId(cs != null ? cs.getId() : null);
        dto.setTitle((cs != null && cs.getTitle() != null && !cs.getTitle().isBlank()) ? cs.getTitle() : defaultTitle(d));
        dto.setDisasterType(d.getDisasterType());
        dto.setLocation(d.getLocation());
        dto.setDate(d.getDate());
        dto.setYear(d.getDate() != null ? d.getDate().getYear() : 0);
        dto.setSeverity(d.getSeverity());
        dto.setStatus("RESOLVED");
        dto.setDescription((cs != null && cs.getDescription() != null && !cs.getDescription().isBlank())
                ? cs.getDescription() : d.getDescription());
        dto.setImageUrl(cs != null ? cs.getImageUrl() : null);
        dto.setPublished(cs == null || cs.isPublished());

        // Timeline from real StatusTimeline + RescueMissions
        List<StatusTimeline> timelines = timelineRepository.findByDisasterIdOrderByChangedAtAsc(disasterId);
        List<RescueMission> missions = missionRepository.findByDisasterIdOrderByIdDesc(disasterId);

        dto.setReportReceivedAt(d.getDate());
        dto.setRescueTeamsAssignedAt(earliest(
                firstTimelineAt(timelines, "ASSIGNED"),
                missions.stream().map(RescueMission::getStartTime).filter(Objects::nonNull).min(LocalDateTime::compareTo).orElse(null)));
        dto.setRescueOperationStartedAt(earliest(
                firstTimelineAt(timelines, "IN_PROGRESS"),
                missions.stream().map(RescueMission::getRescueStartedAt).filter(Objects::nonNull).min(LocalDateTime::compareTo).orElse(null)));
        dto.setArrivalAtDestinationAt(missions.stream()
                .map(m -> m.getArrivalConfirmedAt() != null ? m.getArrivalConfirmedAt() : m.getArrivalReportedAt())
                .filter(Objects::nonNull).min(LocalDateTime::compareTo).orElse(null));
        dto.setIncidentResolvedAt(firstTimelineAt(timelines, "RESOLVED"));

        // Rescue Operations
        Set<String> teams = new LinkedHashSet<>();
        Set<String> hospitals = new LinkedHashSet<>();
        Set<String> shelters = new LinkedHashSet<>();
        List<ResolvedCaseStudyDTO.OperationSummary> opSummaries = new ArrayList<>();
        int completedCount = 0;

        for (RescueMission m : missions) {
            String teamName = m.getTeam() != null ? m.getTeam().getTeamName() : null;
            if (teamName != null && !teamName.isBlank()) teams.add(teamName);
            String dest = null;
            if (m.getDestinationHospital() != null) {
                hospitals.add(m.getDestinationHospital().getName());
                dest = "Hospital: " + m.getDestinationHospital().getName();
            } else if (m.getDestinationShelter() != null) {
                shelters.add(m.getDestinationShelter().getName());
                dest = "Shelter: " + m.getDestinationShelter().getName();
            }
            if (m.getStatus() == MissionStatus.COMPLETED) completedCount++;
            opSummaries.add(new ResolvedCaseStudyDTO.OperationSummary(
                    m.getMissionCode(),
                    teamName != null ? teamName : "Unassigned",
                    m.getStatus() != null ? m.getStatus().name() : "UNKNOWN",
                    dest != null ? dest : "Not recorded",
                    m.getCompletedAt()));
        }
        dto.setTeamsDeployed(new ArrayList<>(teams));
        dto.setOperationsTotal(missions.size());
        dto.setOperationsCompleted(completedCount);
        dto.setOperations(opSummaries);
        dto.setHospitalsInvolved(new ArrayList<>(hospitals));
        dto.setSheltersInvolved(new ArrayList<>(shelters));

        // Resource Utilization
        List<Long> missionIds = missions.stream().map(RescueMission::getId).toList();
        List<ResourceRequest> reqs = missionIds.isEmpty() ? List.of() : resourceRequestRepository.findByMissionIdIn(missionIds);

        List<ResolvedCaseStudyDTO.ResourceUsage> requestedList = new ArrayList<>();
        List<ResolvedCaseStudyDTO.ResourceUsage> distributedList = new ArrayList<>();
        long totalReq = 0;
        long totalDist = 0;

        for (ResourceRequest r : reqs) {
            String rName = r.getResource() != null ? r.getResource().getName() : "Unknown Resource";
            String unit = r.getResource() != null ? r.getResource().getUnit() : "units";
            String wh = r.getWarehouse() != null ? r.getWarehouse().getName() : "Unassigned";
            String st = r.getStatus() != null ? r.getStatus().name() : "PENDING";
            requestedList.add(new ResolvedCaseStudyDTO.ResourceUsage(rName, r.getQuantity(), unit, st, wh));
            totalReq += r.getQuantity();

            if (r.getStatus() == ResourceRequestStatus.APPROVED
                    || r.getStatus() == ResourceRequestStatus.DISPATCHED
                    || r.getStatus() == ResourceRequestStatus.DELIVERED) {
                long qty = r.getApprovedQuantity() != null ? r.getApprovedQuantity() : r.getQuantity();
                distributedList.add(new ResolvedCaseStudyDTO.ResourceUsage(rName, qty, unit, st, wh));
                totalDist += qty;
            }
        }
        for (Resource res : resourceRepository.findByAssignedDisasterId(disasterId)) {
            int qty = Math.max(res.getDeployedQuantity(), res.getQuantity());
            if (qty > 0) {
                distributedList.add(new ResolvedCaseStudyDTO.ResourceUsage(
                        res.getResourceType() != null ? res.getResourceType().name() : "Resource",
                        qty, "units", "DEPLOYED", "Direct Assignment"));
                totalDist += qty;
            }
        }
        dto.setResourcesRequested(requestedList);
        dto.setResourcesApprovedAndDistributed(distributedList);
        dto.setTotalQuantityRequested(totalReq);
        dto.setTotalQuantityDistributed(totalDist);

        // Optional Admin Insights (null when not entered)
        if (cs != null) {
            dto.setResponseStrategy(cs.getResponseStrategy());
            dto.setChallengesFaced(cs.getChallengesFaced());
            dto.setSolutionsImplemented(cs.getSolutionsImplemented());
            dto.setRecommendations(cs.getRecommendations());
            dto.setLessonsLearned(cs.getLessonsLearned());
        }
        return dto;
    }

    @Transactional
    public ResolvedCaseStudyDTO upsertDetails(Long disasterId, ResolvedCaseStudyUpdateRequest req) {
        Disaster d = disasterRepository.findById(disasterId)
                .orElseThrow(() -> new ResourceNotFoundException("Disaster not found: " + disasterId));
        if (d.getStatus() != DisasterStatus.RESOLVED) {
            throw new IllegalArgumentException("Case studies can only be edited for resolved disasters");
        }
        CaseStudy cs = caseStudyRepository.findByDisasterId(disasterId).orElseGet(() -> {
            CaseStudy fresh = new CaseStudy();
            fresh.setDisasterId(disasterId);
            fresh.setTitle(defaultTitle(d));
            fresh.setDisasterType(d.getDisasterType());
            fresh.setLocation(d.getLocation());
            fresh.setDisasterYear(d.getDate() != null ? d.getDate().getYear() : LocalDateTime.now().getYear());
            fresh.setSeverity(d.getSeverity());
            fresh.setDescription(d.getDescription());
            fresh.setCreatedAt(LocalDateTime.now());
            fresh.setPublished(true);
            return fresh;
        });

        if (req.getTitle() != null && !req.getTitle().isBlank()) cs.setTitle(req.getTitle().trim());
        if (req.getDescription() != null) cs.setDescription(req.getDescription().trim());
        if (req.getImageUrl() != null) cs.setImageUrl(req.getImageUrl().isBlank() ? null : req.getImageUrl().trim());
        if (req.getResponseStrategy() != null) cs.setResponseStrategy(blankToNull(req.getResponseStrategy()));
        if (req.getChallengesFaced() != null) cs.setChallengesFaced(blankToNull(req.getChallengesFaced()));
        if (req.getSolutionsImplemented() != null) cs.setSolutionsImplemented(blankToNull(req.getSolutionsImplemented()));
        if (req.getRecommendations() != null) cs.setRecommendations(blankToNull(req.getRecommendations()));
        if (req.getLessonsLearned() != null) cs.setLessonsLearned(blankToNull(req.getLessonsLearned()));
        if (req.getPublished() != null) cs.setPublished(req.getPublished());
        cs.setUpdatedAt(LocalDateTime.now());
        caseStudyRepository.save(cs);
        return getDetail(disasterId);
    }

    @Transactional
    public ResolvedCaseStudyDTO setPublished(Long disasterId, boolean published) {
        ResolvedCaseStudyUpdateRequest req = new ResolvedCaseStudyUpdateRequest();
        req.setPublished(published);
        return upsertDetails(disasterId, req);
    }

    public byte[] exportPdf(Long disasterId) {
        ResolvedCaseStudyDTO cs = getDetail(disasterId);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 36, 36, 40, 36);
        try {
            PdfWriter.getInstance(doc, out);
            doc.open();
            Font h1 = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
            Font h2 = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12);
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 10);
            Font bold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);

            doc.add(new Paragraph("Disaster Case Study: " + cs.getTitle(), h1));
            doc.add(new Paragraph("Status: " + cs.getStatus() + " | Published: " + (cs.isPublished() ? "Yes" : "No"), body));
            doc.add(new Paragraph(" ", body));

            doc.add(new Paragraph("A. Disaster Overview", h2));
            doc.add(new Paragraph("Type: " + val(cs.getDisasterType()) + " | Severity: " + val(cs.getSeverity()), body));
            doc.add(new Paragraph("Location: " + val(cs.getLocation()) + " | Date: " + fmt(cs.getDate()), body));
            doc.add(new Paragraph("Description: " + val(cs.getDescription()), body));
            doc.add(new Paragraph(" ", body));

            doc.add(new Paragraph("B. Response Timeline", h2));
            PdfPTable tlTable = new PdfPTable(2);
            tlTable.setWidthPercentage(100);
            addRow(tlTable, "Report Received", fmt(cs.getReportReceivedAt()), bold, body);
            addRow(tlTable, "Rescue Teams Assigned", fmt(cs.getRescueTeamsAssignedAt()), bold, body);
            addRow(tlTable, "Rescue Operation Started", fmt(cs.getRescueOperationStartedAt()), bold, body);
            addRow(tlTable, "Arrival at Hospital / Shelter", fmt(cs.getArrivalAtDestinationAt()), bold, body);
            addRow(tlTable, "Incident Resolved", fmt(cs.getIncidentResolvedAt()), bold, body);
            doc.add(tlTable);
            doc.add(new Paragraph(" ", body));

            doc.add(new Paragraph("C. Rescue Operations", h2));
            doc.add(new Paragraph("Teams Deployed: " + (cs.getTeamsDeployed().isEmpty() ? "Unavailable" : String.join(", ", cs.getTeamsDeployed())), body));
            doc.add(new Paragraph("Operations Completed: " + cs.getOperationsCompleted() + " / " + cs.getOperationsTotal(), body));
            doc.add(new Paragraph("Hospitals Involved: " + (cs.getHospitalsInvolved().isEmpty() ? "Unavailable" : String.join(", ", cs.getHospitalsInvolved())), body));
            doc.add(new Paragraph("Shelters Involved: " + (cs.getSheltersInvolved().isEmpty() ? "Unavailable" : String.join(", ", cs.getSheltersInvolved())), body));
            doc.add(new Paragraph(" ", body));

            doc.add(new Paragraph("D. Resource Utilization", h2));
            if (cs.getResourcesRequested().isEmpty() && cs.getResourcesApprovedAndDistributed().isEmpty()) {
                doc.add(new Paragraph("Resource utilization records unavailable.", body));
            } else {
                doc.add(new Paragraph("Total Requested: " + cs.getTotalQuantityRequested() + " | Approved/Distributed: " + cs.getTotalQuantityDistributed(), body));
                for (ResolvedCaseStudyDTO.ResourceUsage ru : cs.getResourcesRequested()) {
                    doc.add(new Paragraph("- Requested: " + ru.getResourceName() + " (" + ru.getQuantity() + " " + ru.getUnit() + ") [" + ru.getStatus() + "]", body));
                }
            }
            doc.add(new Paragraph(" ", body));

            doc.add(new Paragraph("E. Admin Insights", h2));
            doc.add(new Paragraph("Response Strategy: " + val(cs.getResponseStrategy()), body));
            doc.add(new Paragraph("Challenges Faced: " + val(cs.getChallengesFaced()), body));
            doc.add(new Paragraph("Solutions Implemented: " + val(cs.getSolutionsImplemented()), body));
            doc.add(new Paragraph("Recommendations: " + val(cs.getRecommendations()), body));
            doc.add(new Paragraph("Lessons Learned: " + val(cs.getLessonsLearned()), body));

            doc.close();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate case study PDF", ex);
        }
        return out.toByteArray();
    }

    private void addRow(PdfPTable table, String label, String value, Font bold, Font body) {
        table.addCell(new PdfPCell(new Phrase(label, bold)));
        table.addCell(new PdfPCell(new Phrase(value, body)));
    }

    private String defaultTitle(Disaster d) {
        return (d.getDisasterType() != null ? d.getDisasterType() : "Disaster")
                + (d.getLocation() != null ? " — " + d.getLocation() : "");
    }

    private LocalDateTime firstTimelineAt(List<StatusTimeline> list, String status) {
        return list.stream()
                .filter(t -> status.equalsIgnoreCase(t.getToStatus()) && t.getChangedAt() != null)
                .map(StatusTimeline::getChangedAt)
                .findFirst().orElse(null);
    }

    private LocalDateTime earliest(LocalDateTime a, LocalDateTime b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.isBefore(b) ? a : b;
    }

    private String clean(String s) {
        return (s == null || s.isBlank() || "ALL".equalsIgnoreCase(s)) ? null : s.trim().toLowerCase();
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private String val(String s) {
        return (s == null || s.isBlank()) ? "Unavailable" : s;
    }

    private String fmt(LocalDateTime dt) {
        return dt == null ? "Unavailable" : dt.format(TS);
    }
}
