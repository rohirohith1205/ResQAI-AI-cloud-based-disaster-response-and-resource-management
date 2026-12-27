package com.disaster.controller;

import com.disaster.dto.CaseStudyDTO;
import com.disaster.dto.CaseStudyRequest;
import com.disaster.dto.ResolvedCaseStudyDTO;
import com.disaster.dto.ResolvedCaseStudyUpdateRequest;
import com.disaster.service.CaseStudyService;
import com.disaster.service.ResolvedCaseStudyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/case-studies")
public class CaseStudyController {
    private final CaseStudyService caseStudyService;
    private final ResolvedCaseStudyService resolvedCaseStudyService;

    public CaseStudyController(CaseStudyService caseStudyService,
                               ResolvedCaseStudyService resolvedCaseStudyService) {
        this.caseStudyService = caseStudyService;
        this.resolvedCaseStudyService = resolvedCaseStudyService;
    }

    @GetMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<List<CaseStudyDTO>> getAllCaseStudies() {
        return ResponseEntity.ok(caseStudyService.getAllCaseStudies());
    }

    @GetMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<CaseStudyDTO> getCaseStudyById(@PathVariable Long id) {
        return ResponseEntity.ok(caseStudyService.getCaseStudyById(id));
    }

    @PostMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_MANAGE')")
    public ResponseEntity<CaseStudyDTO> createCaseStudy(@Valid @RequestBody CaseStudyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(caseStudyService.createCaseStudy(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_MANAGE')")
    public ResponseEntity<CaseStudyDTO> updateCaseStudy(@PathVariable Long id, @Valid @RequestBody CaseStudyRequest request) {
        return ResponseEntity.ok(caseStudyService.updateCaseStudy(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_MANAGE')")
    public ResponseEntity<Void> deleteCaseStudy(@PathVariable Long id) {
        caseStudyService.deleteCaseStudy(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<?> search(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String disasterType,
            @RequestParam(required = false) String location) {
        String effectiveType = (disasterType != null && !disasterType.isEmpty()) ? disasterType : type;
        if (year != null)
            return ResponseEntity.ok(caseStudyService.searchByYear(year));
        if (effectiveType != null && !effectiveType.isEmpty())
            return ResponseEntity.ok(caseStudyService.searchByDisasterType(effectiveType));
        if (location != null && !location.isEmpty())
            return ResponseEntity.ok(caseStudyService.searchByLocation(location));
        return ResponseEntity.ok(caseStudyService.getAllCaseStudies());
    }

    @GetMapping("/comparison")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<List<CaseStudyDTO>> getComparison(
            @RequestParam(required = false) String disasterType,
            @RequestParam(required = false) Integer yearFrom,
            @RequestParam(required = false) Integer yearTo,
            @RequestParam(required = false) Integer fromYear,
            @RequestParam(required = false) Integer toYear) {
        Integer effectiveFrom = fromYear != null ? fromYear : yearFrom;
        Integer effectiveTo = toYear != null ? toYear : yearTo;
        return ResponseEntity.ok(caseStudyService.getComparisonData(disasterType, effectiveFrom, effectiveTo));
    }

    // ------------------------------------------------------------------
    // Historical Resolved Disaster Case Studies
    // ------------------------------------------------------------------

    @GetMapping("/resolved")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<List<ResolvedCaseStudyDTO>> listResolved(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String disasterType,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) Boolean publishedOnly) {
        return ResponseEntity.ok(resolvedCaseStudyService.listResolved(
                search, disasterType, location, year, severity, publishedOnly));
    }

    @GetMapping("/resolved/{disasterId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<ResolvedCaseStudyDTO> getResolvedDetail(@PathVariable Long disasterId) {
        return ResponseEntity.ok(resolvedCaseStudyService.getDetail(disasterId));
    }

    @PutMapping("/resolved/{disasterId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_MANAGE')")
    public ResponseEntity<ResolvedCaseStudyDTO> updateResolvedCaseStudy(
            @PathVariable Long disasterId,
            @RequestBody ResolvedCaseStudyUpdateRequest request) {
        return ResponseEntity.ok(resolvedCaseStudyService.upsertDetails(disasterId, request));
    }

    @PutMapping("/resolved/{disasterId}/publish")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_MANAGE')")
    public ResponseEntity<ResolvedCaseStudyDTO> publishResolvedCaseStudy(
            @PathVariable Long disasterId,
            @RequestBody Map<String, Boolean> body) {
        boolean published = Boolean.TRUE.equals(body.get("published"));
        return ResponseEntity.ok(resolvedCaseStudyService.setPublished(disasterId, published));
    }

    @GetMapping("/resolved/{disasterId}/pdf")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'CASE_STUDY_VIEW')")
    public ResponseEntity<byte[]> exportResolvedPdf(@PathVariable Long disasterId) {
        byte[] pdf = resolvedCaseStudyService.exportPdf(disasterId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=case-study-" + disasterId + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
