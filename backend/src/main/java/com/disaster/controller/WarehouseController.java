package com.disaster.controller;

import com.disaster.dto.WarehouseStatsDTO;
import com.disaster.dto.WarehouseStockDTO;
import com.disaster.entity.Warehouse;
import com.disaster.service.WarehouseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/warehouses")
public class WarehouseController {

    private final WarehouseService warehouseService;

    public WarehouseController(WarehouseService warehouseService) {
        this.warehouseService = warehouseService;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<Warehouse>> getAllWarehouses(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(warehouseService.getAllWarehouses(state, city, status, search));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Warehouse> getWarehouseById(@PathVariable Long id) {
        return warehouseService.getWarehouseById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/stock")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<WarehouseStockDTO>> getWarehouseStock(@PathVariable Long id) {
        return ResponseEntity.ok(warehouseService.getStockByWarehouseId(id));
    }

    @GetMapping("/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<WarehouseStatsDTO> getStats() {
        return ResponseEntity.ok(warehouseService.getWarehouseStats());
    }

    @GetMapping("/states")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<String>> getStates() {
        return ResponseEntity.ok(warehouseService.getDistinctStates());
    }

    @GetMapping("/cities")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<String>> getCities() {
        return ResponseEntity.ok(warehouseService.getDistinctCities());
    }
}
