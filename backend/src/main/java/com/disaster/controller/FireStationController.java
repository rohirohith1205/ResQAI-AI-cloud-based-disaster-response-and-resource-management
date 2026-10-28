package com.disaster.controller;

import com.disaster.dto.FireStationStatsDTO;
import com.disaster.entity.FireStation;
import com.disaster.service.FireStationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fire-stations")
public class FireStationController {

    private final FireStationService fireStationService;

    public FireStationController(FireStationService fireStationService) {
        this.fireStationService = fireStationService;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<FireStation>> getAllStations(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(fireStationService.getAllStations(state, city, status, search));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FireStation> getStationById(@PathVariable Long id) {
        return fireStationService.getStationById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FireStationStatsDTO> getStats() {
        return ResponseEntity.ok(fireStationService.getStats());
    }

    @GetMapping("/states")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<String>> getStates() {
        return ResponseEntity.ok(fireStationService.getDistinctStates());
    }

    @GetMapping("/cities")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<String>> getCities() {
        return ResponseEntity.ok(fireStationService.getDistinctCities());
    }
}
