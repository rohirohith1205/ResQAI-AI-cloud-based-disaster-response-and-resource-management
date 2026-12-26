package com.disaster.service;

import com.disaster.dto.ResourceRequestDTO;
import com.disaster.entity.*;
import com.disaster.enums.MissionStatus;
import com.disaster.enums.ResourceRequestStatus;
import com.disaster.exception.ResourceNotFoundException;
import com.disaster.repository.*;
import com.disaster.security.UserDetailsImpl;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ResourceRequestService {
    private final ResourceRequestRepository requestRepository;
    private final RescueMissionRepository missionRepository;
    private final ResourceCatalogRepository catalogRepository;
    private final UserRepository userRepository;
    private final WarehouseRepository warehouseRepository;
    private final WarehouseStockRepository warehouseStockRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final NotificationService notificationService;

    public ResourceRequestService(ResourceRequestRepository requestRepository,
                                  RescueMissionRepository missionRepository,
                                  ResourceCatalogRepository catalogRepository,
                                  UserRepository userRepository,
                                  WarehouseRepository warehouseRepository,
                                  WarehouseStockRepository warehouseStockRepository,
                                  InventoryTransactionRepository transactionRepository,
                                  NotificationService notificationService) {
        this.requestRepository = requestRepository;
        this.missionRepository = missionRepository;
        this.catalogRepository = catalogRepository;
        this.userRepository = userRepository;
        this.warehouseRepository = warehouseRepository;
        this.warehouseStockRepository = warehouseStockRepository;
        this.transactionRepository = transactionRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<ResourceRequestDTO> getAll(UserDetailsImpl actor) {
        boolean isRequesterRole = actor.getRole() == Role.RESCUE_MANAGER
                || actor.getRole() == Role.HOSPITAL_MANAGER
                || actor.getRole() == Role.SHELTER_MANAGER;
        List<ResourceRequest> requests = isRequesterRole
                ? requestRepository.findByRequestedByIdOrderByRequestedAtDesc(actor.getId())
                : requestRepository.findAllByOrderByRequestedAtDesc();
        return requests.stream().map(ResourceRequestDTO::fromEntity).toList();
    }

    @Transactional(readOnly = true)
    public ResourceRequestDTO getById(Long id, UserDetailsImpl actor) {
        ResourceRequest request = findRequest(id);
        assertCanView(request, actor);
        return ResourceRequestDTO.fromEntity(request);
    }

    @Transactional
    public ResourceRequestDTO create(ResourceRequestDTO dto, UserDetailsImpl actor) {
        if (dto.getQuantity() <= 0) throw new IllegalArgumentException("Required quantity must be greater than zero");
        if (dto.getDeliveryLocation() == null || dto.getDeliveryLocation().isBlank()) {
            throw new IllegalArgumentException("Delivery location is required");
        }
        RescueMission mission = null;
        if (actor.getRole() == Role.RESCUE_MANAGER) {
            if (dto.getMissionId() == null) {
                throw new IllegalArgumentException("Rescue operation is required");
            }
            mission = missionRepository.findById(dto.getMissionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Rescue operation not found"));
            boolean adminAssigned = mission.getAssignedBy() != null && userRepository.findByUsername(mission.getAssignedBy())
                    .map(user -> user.getRole() == Role.ADMIN).orElse(false);
            if (!adminAssigned) throw new IllegalArgumentException("Resource requests are limited to Admin-assigned operations");
            if (mission.getTeam() == null || mission.getDisaster() == null
                    || mission.getStatus() == MissionStatus.COMPLETED || mission.getStatus() == MissionStatus.CANCELLED) {
                throw new IllegalArgumentException("Resources can only be requested for an active assigned operation");
            }
        } else if (dto.getMissionId() != null) {
            mission = missionRepository.findById(dto.getMissionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Rescue operation not found"));
        }
        ResourceCatalog resource = catalogRepository.findById(dto.getResourceId())
                .orElseThrow(() -> new ResourceNotFoundException("Resource catalog item not found"));
        User requester = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Requesting user not found"));
        ResourceRequest request = new ResourceRequest();
        request.setMission(mission);
        request.setResource(resource);
        request.setRequestedBy(requester);
        request.setQuantity(dto.getQuantity());
        request.setPriority(dto.getPriority() == null || dto.getPriority().isBlank() ? "MEDIUM" : dto.getPriority().toUpperCase());
        request.setDeliveryLocation(dto.getDeliveryLocation().trim());
        request.setDescription(dto.getDescription());
        request.setStatus(ResourceRequestStatus.PENDING);
        request.setRequestedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        ResourceRequest saved = requestRepository.save(request);

        // Notify Admins, DMOs, and Warehouse Managers
        List<User> requestManagers = java.util.stream.Stream.of(
                userRepository.findByRole(Role.ADMIN),
                userRepository.findByRole(Role.DMO),
                userRepository.findByRole(Role.WAREHOUSE_MANAGER)
        ).flatMap(List::stream).distinct().toList();

        String sourceLabel = mission != null ? mission.getMissionCode() : dto.getDeliveryLocation().trim();
        String notifTitle = actor.getRole() == Role.HOSPITAL_MANAGER ? "New hospital supply request"
                : actor.getRole() == Role.SHELTER_MANAGER ? "New shelter supply request"
                : "New rescue resource request";
        requestManagers.stream().filter(User::isActive)
            .forEach(user -> notificationService.createNotification(user.getId(), notifTitle,
                resource.getName() + " (" + dto.getQuantity() + " " + resource.getUnit() + ") requested for " + sourceLabel, "INFO"));
        return ResourceRequestDTO.fromEntity(saved);
    }

    @Transactional
    public ResourceRequestDTO updateStatus(Long id, ResourceRequestStatus status, Long warehouseId,
                                           Long approvedQuantity, String dispatchNotes,
                                           String trackingNumber, String note, UserDetailsImpl actor) {
        ResourceRequest request = findRequest(id);
        ResourceRequestStatus current = request.getStatus();

        boolean valid = switch (current) {
            case PENDING -> status == ResourceRequestStatus.APPROVED || status == ResourceRequestStatus.REJECTED;
            case APPROVED -> status == ResourceRequestStatus.DISPATCHED || status == ResourceRequestStatus.REJECTED;
            case DISPATCHED -> status == ResourceRequestStatus.DELIVERED;
            default -> false;
        };
        if (!valid) {
            throw new IllegalArgumentException("Invalid resource request transition: " + current + " -> " + status);
        }

        // Warehouse Manager cannot confirm delivery on behalf of Rescue Manager
        if (status == ResourceRequestStatus.DELIVERED) {
            if (actor.getRole() == Role.WAREHOUSE_MANAGER) {
                throw new AccessDeniedException("Warehouse Manager is not permitted to confirm delivery on behalf of Rescue Manager. Delivery confirmation must be performed by Rescue Manager.");
            }
        }

        if (status == ResourceRequestStatus.REJECTED && (note == null || note.isBlank())) {
            throw new IllegalArgumentException("A rejection reason is required");
        }

        Warehouse warehouse = null;
        if (warehouseId != null) {
            warehouse = warehouseRepository.findById(warehouseId)
                    .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found"));
            if (!"ACTIVE".equalsIgnoreCase(warehouse.getStatus())) {
                throw new IllegalArgumentException("Warehouse is not active");
            }
            request.setWarehouse(warehouse);
        } else {
            warehouse = request.getWarehouse();
        }

        // Handle inventory logic based on transition
        if (status == ResourceRequestStatus.APPROVED) {
            if (warehouse == null) {
                throw new IllegalArgumentException("Please select a fulfilling warehouse to approve this request");
            }
            long qtyToApprove = (approvedQuantity != null && approvedQuantity > 0)
                    ? approvedQuantity
                    : request.getQuantity();

            // Lock warehouse stock to prevent concurrent over-allocation
            WarehouseStock stock = warehouseStockRepository
                    .findByWarehouseIdAndResourceIdForUpdate(warehouse.getId(), request.getResource().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Stock record not found for " + request.getResource().getName() + " in " + request.getWarehouse().getName()));

            long availableStock = stock.getTotalQuantity() - stock.getReservedQuantity();
            if (qtyToApprove > availableStock) {
                throw new IllegalArgumentException("Insufficient stock in " + warehouse.getName() +
                        ". Available: " + availableStock + " " + request.getResource().getUnit() +
                        ", requested to approve: " + qtyToApprove);
            }

            // Reserve stock
            stock.setReservedQuantity(stock.getReservedQuantity() + qtyToApprove);
            stock.setAvailableQuantity(stock.getTotalQuantity() - stock.getReservedQuantity());
            stock.setLastUpdated(LocalDateTime.now());
            warehouseStockRepository.save(stock);

            request.setApprovedQuantity(qtyToApprove);
            request.setWarehouse(warehouse);

            // Record transaction
            InventoryTransaction tx = new InventoryTransaction(
                    warehouse, request.getResource(), "RESERVATION", qtyToApprove,
                    stock.getTotalQuantity(), stock.getTotalQuantity(),
                    "RESOURCE_REQUEST", request.getId(), actor.getUsername(),
                    "Reserved " + qtyToApprove + " " + request.getResource().getUnit() + " for request RR-" + request.getId() + " (" + requestLabel(request) + ")" + (note != null && !note.isBlank() ? ": " + note : "")
            );
            transactionRepository.save(tx);
        } else if (status == ResourceRequestStatus.REJECTED) {
            // If was previously APPROVED, release the reserved stock
            if (current == ResourceRequestStatus.APPROVED && request.getWarehouse() != null) {
                long qtyToRelease = request.getApprovedQuantity() != null ? request.getApprovedQuantity() : request.getQuantity();
                WarehouseStock stock = warehouseStockRepository
                        .findByWarehouseIdAndResourceIdForUpdate(request.getWarehouse().getId(), request.getResource().getId())
                        .orElse(null);
                if (stock != null) {
                    stock.setReservedQuantity(Math.max(0, stock.getReservedQuantity() - qtyToRelease));
                    stock.setAvailableQuantity(stock.getTotalQuantity() - stock.getReservedQuantity());
                    stock.setLastUpdated(LocalDateTime.now());
                    warehouseStockRepository.save(stock);

                    InventoryTransaction tx = new InventoryTransaction(
                            request.getWarehouse(), request.getResource(), "RESERVATION_RELEASE", qtyToRelease,
                            stock.getTotalQuantity(), stock.getTotalQuantity(),
                            "RESOURCE_REQUEST", request.getId(), actor.getUsername(),
                            "Released reservation of " + qtyToRelease + " " + request.getResource().getUnit() + " due to rejection: " + note
                    );
                    transactionRepository.save(tx);
                }
            }
        } else if (status == ResourceRequestStatus.DISPATCHED) {
            if (warehouse == null) {
                throw new IllegalArgumentException("Select a warehouse before dispatching this request");
            }
            long dispatchQty = request.getApprovedQuantity() != null ? request.getApprovedQuantity() : request.getQuantity();

            WarehouseStock stock = warehouseStockRepository
                    .findByWarehouseIdAndResourceIdForUpdate(warehouse.getId(), request.getResource().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Stock record not found for dispatch"));

            long prevTotal = stock.getTotalQuantity();
            if (dispatchQty > prevTotal) {
                throw new IllegalArgumentException("Physical stock insufficient for dispatch. Physical total: " + prevTotal + ", dispatching: " + dispatchQty);
            }

            // Consistent deduction: physical stock & reserved stock are reduced, dispatched/assigned stock increased
            stock.setTotalQuantity(prevTotal - dispatchQty);
            stock.setReservedQuantity(Math.max(0, stock.getReservedQuantity() - dispatchQty));
            stock.setAssignedQuantity(stock.getAssignedQuantity() + dispatchQty);
            stock.setAvailableQuantity(stock.getTotalQuantity() - stock.getReservedQuantity());
            stock.setLastUpdated(LocalDateTime.now());
            warehouseStockRepository.save(stock);

            request.setDispatchedAt(LocalDateTime.now());
            if (dispatchNotes != null && !dispatchNotes.isBlank()) request.setDispatchNotes(dispatchNotes.trim());
            if (trackingNumber != null && !trackingNumber.isBlank()) request.setTrackingNumber(trackingNumber.trim());

            // Record transaction
            InventoryTransaction tx = new InventoryTransaction(
                    warehouse, request.getResource(), "DISPATCH", dispatchQty,
                    prevTotal, stock.getTotalQuantity(),
                    "DISPATCH", request.getId(), actor.getUsername(),
                    "Dispatched " + dispatchQty + " " + request.getResource().getUnit() + " to " + request.getDeliveryLocation() + (dispatchNotes != null && !dispatchNotes.isBlank() ? " (" + dispatchNotes + ")" : "")
            );
            transactionRepository.save(tx);
        } else if (status == ResourceRequestStatus.DELIVERED) {
            request.setDeliveredAt(LocalDateTime.now());
        }

        request.setStatus(status);
        request.setUpdatedAt(LocalDateTime.now());
        request.setDecidedBy(actor.getUsername());
        request.setDecisionNote(note);

        ResourceRequest saved = requestRepository.save(request);

        // Notify relevant parties
        String title = "Resource request " + status.name().toLowerCase();
        String message = saved.getResource().getName() + " request for " + requestLabel(saved)
                + " is now " + status.name().toLowerCase() + (note == null || note.isBlank() ? "." : ": " + note);
        notificationService.createNotification(saved.getRequestedBy().getId(), title, message, "INFO");

        // If delivered, also notify warehouse managers
        if (status == ResourceRequestStatus.DELIVERED) {
            List<User> whManagers = userRepository.findByRole(Role.WAREHOUSE_MANAGER);
            whManagers.stream().filter(User::isActive).forEach(u ->
                    notificationService.createNotification(u.getId(), "Delivery confirmed",
                            "Delivery confirmed for " + saved.getResource().getName() + " (" + requestLabel(saved) + ")", "SUCCESS"));
        }

        return ResourceRequestDTO.fromEntity(saved);
    }

    @Transactional
    public ResourceRequestDTO confirmDelivery(Long id, UserDetailsImpl actor) {
        ResourceRequest request = findRequest(id);
        if (request.getStatus() != ResourceRequestStatus.DISPATCHED) {
            throw new IllegalArgumentException("Only dispatched requests can have delivery confirmed");
        }
        if (actor.getRole() == Role.WAREHOUSE_MANAGER) {
            throw new AccessDeniedException("Warehouse Manager cannot confirm delivery on behalf of requester");
        }
        boolean isRequesterRole = actor.getRole() == Role.RESCUE_MANAGER
                || actor.getRole() == Role.HOSPITAL_MANAGER
                || actor.getRole() == Role.SHELTER_MANAGER;
        if (isRequesterRole && !request.getRequestedBy().getId().equals(actor.getId())) {
            throw new AccessDeniedException("You can only confirm delivery for your own requests");
        }

        request.setStatus(ResourceRequestStatus.DELIVERED);
        request.setDeliveredAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        ResourceRequest saved = requestRepository.save(request);

        // Notify requester and Warehouse Managers
        notificationService.createNotification(request.getRequestedBy().getId(),
                "Delivery confirmed",
                "Delivery of " + request.getResource().getName() + " confirmed for " + requestLabel(request),
                "SUCCESS");

        List<User> whManagers = userRepository.findByRole(Role.WAREHOUSE_MANAGER);
        whManagers.stream().filter(User::isActive).forEach(u ->
                notificationService.createNotification(u.getId(), "Delivery confirmed",
                        actor.getUsername() + " confirmed receipt of " + saved.getResource().getName() + " for " + requestLabel(saved), "SUCCESS"));

        return ResourceRequestDTO.fromEntity(saved);
    }

    private String requestLabel(ResourceRequest request) {
        return request.getMission() != null ? request.getMission().getMissionCode() : request.getDeliveryLocation();
    }

    private ResourceRequest findRequest(Long id) {
        return requestRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Resource request not found"));
    }

    private void assertCanView(ResourceRequest request, UserDetailsImpl actor) {
        boolean isRequesterRole = actor.getRole() == Role.RESCUE_MANAGER
                || actor.getRole() == Role.HOSPITAL_MANAGER
                || actor.getRole() == Role.SHELTER_MANAGER;
        if (isRequesterRole && !request.getRequestedBy().getId().equals(actor.getId())) {
            throw new AccessDeniedException("You may only view your own resource requests");
        }
    }
}
