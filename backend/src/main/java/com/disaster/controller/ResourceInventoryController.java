package com.disaster.controller;

import com.disaster.dto.InventoryTransactionDTO;
import com.disaster.dto.PageResponse;
import com.disaster.dto.ResourceInventoryStatsDTO;
import com.disaster.dto.WarehouseStockDTO;
import com.disaster.entity.ResourceCatalog;
import com.disaster.security.UserDetailsImpl;
import com.disaster.service.WarehouseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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

    @GetMapping("/inventory/paged")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PageResponse<WarehouseStockDTO>> getInventoryPaged(
            @RequestParam(required = false) Long resourceId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return ResponseEntity.ok(warehouseService.getInventoryStockPaged(
                resourceId, warehouseId, state, city, category, search, page, size));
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

    @PostMapping("/stock/add")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'RESOURCE_MANAGE', 'WAREHOUSE_MANAGE')")
    public ResponseEntity<WarehouseStockDTO> addStock(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserDetailsImpl actor) {
        Long warehouseId = Long.valueOf(body.get("warehouseId").toString());
        Long resourceId = Long.valueOf(body.get("resourceId").toString());
        long quantity = Long.parseLong(body.get("quantity").toString());
        String notes = body.get("notes") != null ? body.get("notes").toString() : null;
        String performedBy = actor != null ? actor.getUsername() : "Warehouse Manager";
        return ResponseEntity.ok(warehouseService.addStock(warehouseId, resourceId, quantity, performedBy, notes));
    }

    @PostMapping("/stock/adjust")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'RESOURCE_MANAGE', 'WAREHOUSE_MANAGE')")
    public ResponseEntity<WarehouseStockDTO> adjustStock(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserDetailsImpl actor) {
        Long warehouseId = Long.valueOf(body.get("warehouseId").toString());
        Long resourceId = Long.valueOf(body.get("resourceId").toString());
        long newTotalQuantity = Long.parseLong(body.get("newTotalQuantity").toString());
        Long minStockLevel = body.get("minStockLevel") != null ? Long.parseLong(body.get("minStockLevel").toString()) : null;
        String reason = body.get("reason") != null ? body.get("reason").toString() : null;
        String performedBy = actor != null ? actor.getUsername() : "Warehouse Manager";
        return ResponseEntity.ok(warehouseService.adjustStock(warehouseId, resourceId, newTotalQuantity, minStockLevel, reason, performedBy));
    }

    @GetMapping("/transactions")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'RESOURCE_VIEW', 'WAREHOUSE_VIEW')")
    public ResponseEntity<List<InventoryTransactionDTO>> getTransactions(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) Long resourceId,
            @RequestParam(required = false) String type) {
        return ResponseEntity.ok(warehouseService.getTransactions(warehouseId, resourceId, type));
    }

    @GetMapping("/transactions/paged")
    @PreAuthorize("@rbacService.hasAnyPermission(authentication.principal, 'RESOURCE_VIEW', 'WAREHOUSE_VIEW')")
    public ResponseEntity<PageResponse<InventoryTransactionDTO>> getTransactionsPaged(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) Long resourceId,
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return ResponseEntity.ok(warehouseService.getTransactionsPaged(warehouseId, resourceId, type, page, size));
    }
}
