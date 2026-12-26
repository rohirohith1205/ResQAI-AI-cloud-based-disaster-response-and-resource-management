package com.disaster.controller;

import com.disaster.dto.WarehouseManagerDashboardDTO;
import com.disaster.dto.WarehouseStatsDTO;
import com.disaster.dto.WarehouseStockDTO;
import com.disaster.entity.Warehouse;
import com.disaster.service.WarehouseService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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

    @GetMapping("/dashboard")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'RESOURCE_VIEW', 'WAREHOUSE_VIEW')")
    public ResponseEntity<WarehouseManagerDashboardDTO> getDashboard() {
        return ResponseEntity.ok(warehouseService.getWarehouseManagerDashboard());
    }

    @PostMapping
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'WAREHOUSE_MANAGE', 'RESOURCE_MANAGE')")
    public ResponseEntity<Warehouse> createWarehouse(@RequestBody Warehouse warehouse) {
        return ResponseEntity.status(HttpStatus.CREATED).body(warehouseService.createWarehouse(warehouse));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'WAREHOUSE_MANAGE', 'RESOURCE_MANAGE')")
    public ResponseEntity<Warehouse> updateWarehouse(@PathVariable Long id, @RequestBody Warehouse warehouse) {
        return ResponseEntity.ok(warehouseService.updateWarehouse(id, warehouse));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'WAREHOUSE_MANAGE', 'RESOURCE_MANAGE')")
    public ResponseEntity<Warehouse> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(warehouseService.updateWarehouseStatus(id, body.get("status")));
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
