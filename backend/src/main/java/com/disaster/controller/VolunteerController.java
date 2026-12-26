package com.disaster.controller;

import com.disaster.dto.PageResponse;
import com.disaster.dto.VolunteerDTO;
import com.disaster.service.VolunteerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/volunteers")
public class VolunteerController {
    private final VolunteerService volunteerService;

    public VolunteerController(VolunteerService volunteerService) {
        this.volunteerService = volunteerService;
    }

    @GetMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_VIEW')")
    public ResponseEntity<List<VolunteerDTO>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String specialization,
            @RequestParam(required = false) String availability) {
        if ((search != null && !search.isBlank()) ||
            (specialization != null && !specialization.isBlank()) ||
            (availability != null && !availability.isBlank())) {
            return ResponseEntity.ok(volunteerService.getAll(search, specialization, availability));
        }
        return ResponseEntity.ok(volunteerService.getAll());
    }

    @GetMapping("/paged")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_VIEW')")
    public ResponseEntity<PageResponse<VolunteerDTO>> getPaged(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String specialization,
            @RequestParam(required = false) String availability,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return ResponseEntity.ok(volunteerService.getPaged(search, specialization, availability, page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_VIEW')")
    public ResponseEntity<VolunteerDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(volunteerService.getById(id));
    }

    @GetMapping("/by-volunteer-id/{volunteerId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_VIEW')")
    public ResponseEntity<VolunteerDTO> getByVolunteerId(@PathVariable String volunteerId) {
        return ResponseEntity.ok(volunteerService.getByVolunteerId(volunteerId));
    }

    @GetMapping("/available")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_VIEW')")
    public ResponseEntity<List<VolunteerDTO>> getAvailable() {
        return ResponseEntity.ok(volunteerService.getAvailable());
    }

    @PostMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_MANAGE')")
    public ResponseEntity<VolunteerDTO> create(@Valid @RequestBody VolunteerDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(volunteerService.create(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_MANAGE')")
    public ResponseEntity<VolunteerDTO> update(@PathVariable Long id, @Valid @RequestBody VolunteerDTO dto) {
        return ResponseEntity.ok(volunteerService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'VOLUNTEER_MANAGE')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        volunteerService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
