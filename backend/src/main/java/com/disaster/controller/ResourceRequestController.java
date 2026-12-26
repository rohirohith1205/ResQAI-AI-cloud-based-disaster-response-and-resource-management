package com.disaster.controller;

import com.disaster.dto.ResourceRequestDTO;
import com.disaster.enums.ResourceRequestStatus;
import com.disaster.security.UserDetailsImpl;
import com.disaster.service.ResourceRequestService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resource-requests")
public class ResourceRequestController {
    private final ResourceRequestService service;

    public ResourceRequestController(ResourceRequestService service) { this.service = service; }

    @GetMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESOURCE_REQUEST_VIEW')")
    public ResponseEntity<List<ResourceRequestDTO>> getAll(@AuthenticationPrincipal UserDetailsImpl actor) {
        return ResponseEntity.ok(service.getAll(actor));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESOURCE_REQUEST_VIEW')")
    public ResponseEntity<ResourceRequestDTO> getById(@PathVariable Long id,
                                                       @AuthenticationPrincipal UserDetailsImpl actor) {
        return ResponseEntity.ok(service.getById(id, actor));
    }

    @PostMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESOURCE_REQUEST_CREATE')")
    public ResponseEntity<ResourceRequestDTO> create(@RequestBody ResourceRequestDTO dto,
                                                      @AuthenticationPrincipal UserDetailsImpl actor) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto, actor));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESOURCE_REQUEST_MANAGE')")
    public ResponseEntity<ResourceRequestDTO> updateStatus(@PathVariable Long id,
                                                            @RequestBody Map<String, Object> body,
                                                            @AuthenticationPrincipal UserDetailsImpl actor) {
        ResourceRequestStatus status = ResourceRequestStatus.valueOf(body.get("status").toString());
        Long warehouseId = body.get("warehouseId") == null || body.get("warehouseId").toString().isBlank()
                ? null : Long.valueOf(body.get("warehouseId").toString());
        Long approvedQuantity = body.get("approvedQuantity") == null || body.get("approvedQuantity").toString().isBlank()
                ? null : Long.valueOf(body.get("approvedQuantity").toString());
        String dispatchNotes = body.get("dispatchNotes") != null ? body.get("dispatchNotes").toString() : null;
        String trackingNumber = body.get("trackingNumber") != null ? body.get("trackingNumber").toString() : null;
        String note = body.get("note") != null ? body.get("note").toString() : null;

        return ResponseEntity.ok(service.updateStatus(id, status, warehouseId, approvedQuantity, dispatchNotes, trackingNumber, note, actor));
    }

    @PutMapping("/{id}/confirm-delivery")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESOURCE_REQUEST_VIEW')")
    public ResponseEntity<ResourceRequestDTO> confirmDelivery(@PathVariable Long id,
                                                              @AuthenticationPrincipal UserDetailsImpl actor) {
        return ResponseEntity.ok(service.confirmDelivery(id, actor));
    }
}
