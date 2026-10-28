package com.disaster.controller;

import com.disaster.dto.ResourceInventoryStatsDTO;
import com.disaster.dto.WarehouseStockDTO;
import com.disaster.entity.ResourceCatalog;
import com.disaster.service.WarehouseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/resources")
public class ResourceInventoryController {

    private final WarehouseService warehouseService;

    public ResourceInventoryController(WarehouseService warehouseService) {
        this.warehouseService = warehouseService;
    }

    @GetMapping("/inventory")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<WarehouseStockDTO>> getInventory(
            @RequestParam(required = false) Long resourceId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(warehouseService.getInventoryStock(resourceId, warehouseId, state, city, category, search));
    }

    @GetMapping("/inventory/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ResourceInventoryStatsDTO> getInventoryStats() {
        return ResponseEntity.ok(warehouseService.getInventoryStats());
    }

    @GetMapping("/catalog")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ResourceCatalog>> getCatalog() {
        return ResponseEntity.ok(warehouseService.getAllResourceCatalog());
    }
}
