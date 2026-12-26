package com.disaster.service;

import com.disaster.dto.*;
import com.disaster.entity.*;
import com.disaster.enums.ResourceRequestStatus;
import com.disaster.exception.ResourceNotFoundException;
import com.disaster.repository.*;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;
    private final ResourceCatalogRepository resourceCatalogRepository;
    private final WarehouseStockRepository warehouseStockRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final ResourceRequestRepository resourceRequestRepository;

    public WarehouseService(WarehouseRepository warehouseRepository,
                            ResourceCatalogRepository resourceCatalogRepository,
                            WarehouseStockRepository warehouseStockRepository,
                            InventoryTransactionRepository transactionRepository,
                            ResourceRequestRepository resourceRequestRepository) {
        this.warehouseRepository = warehouseRepository;
        this.resourceCatalogRepository = resourceCatalogRepository;
        this.warehouseStockRepository = warehouseStockRepository;
        this.transactionRepository = transactionRepository;
        this.resourceRequestRepository = resourceRequestRepository;
    }

    public List<Warehouse> getAllWarehouses(String state, String city, String status, String query) {
        List<Warehouse> all = warehouseRepository.findAll();

        String cleanState = (state != null && !state.isBlank() && !"ALL".equalsIgnoreCase(state)) ? state.trim().toLowerCase() : null;
        String cleanCity = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city)) ? city.trim().toLowerCase() : null;
        String cleanStatus = (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) ? status.trim().toLowerCase() : null;
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim().toLowerCase() : null;

        if (cleanState == null && cleanCity == null && cleanStatus == null && cleanQuery == null) {
            return all;
        }

        return all.stream().filter(w -> {
            if (cleanState != null && (w.getState() == null || !w.getState().toLowerCase().contains(cleanState))) {
                return false;
            }
            if (cleanCity != null && (w.getCity() == null || !w.getCity().toLowerCase().contains(cleanCity))) {
                return false;
            }
            if (cleanStatus != null && (w.getStatus() == null || !w.getStatus().equalsIgnoreCase(cleanStatus))) {
                return false;
            }
            if (cleanQuery != null) {
                boolean nameMatch = w.getName() != null && w.getName().toLowerCase().contains(cleanQuery);
                boolean addressMatch = w.getAddress() != null && w.getAddress().toLowerCase().contains(cleanQuery);
                if (!nameMatch && !addressMatch) {
                    return false;
                }
            }
            return true;
        }).collect(Collectors.toList());
    }

    public Optional<Warehouse> getWarehouseById(Long id) {
        return warehouseRepository.findById(id);
    }

    @Transactional
    @CacheEvict(value = {"warehouseStates", "warehouseCities"}, allEntries = true)
    public Warehouse createWarehouse(Warehouse warehouse) {
        if (warehouse.getName() == null || warehouse.getName().isBlank()) {
            throw new IllegalArgumentException("Warehouse name is required");
        }
        if (warehouse.getStatus() == null || warehouse.getStatus().isBlank()) {
            warehouse.setStatus("ACTIVE");
        }
        if (warehouse.getCapacity() == null || warehouse.getCapacity() <= 0) {
            warehouse.setCapacity(10000L);
        }
        Warehouse saved = warehouseRepository.save(warehouse);

        // Seed default stock records for all catalog resources
        List<ResourceCatalog> catalog = resourceCatalogRepository.findAll();
        for (ResourceCatalog rc : catalog) {
            WarehouseStock stock = new WarehouseStock(
                    null, saved, rc, 0L, 0L, 0L, 0L, 50L, LocalDateTime.now()
            );
            warehouseStockRepository.save(stock);
        }
        return saved;
    }

    @Transactional
    @CacheEvict(value = {"warehouseStates", "warehouseCities"}, allEntries = true)
    public Warehouse updateWarehouse(Long id, Warehouse incoming) {
        Warehouse existing = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id " + id));

        if (incoming.getName() != null && !incoming.getName().isBlank()) {
            existing.setName(incoming.getName().trim());
        }
        if (incoming.getCity() != null) existing.setCity(incoming.getCity().trim());
        if (incoming.getState() != null) existing.setState(incoming.getState().trim());
        if (incoming.getAddress() != null) existing.setAddress(incoming.getAddress().trim());
        if (incoming.getLatitude() != 0) existing.setLatitude(incoming.getLatitude());
        if (incoming.getLongitude() != 0) existing.setLongitude(incoming.getLongitude());
        if (incoming.getContactPerson() != null) existing.setContactPerson(incoming.getContactPerson().trim());
        if (incoming.getContactPhone() != null) existing.setContactPhone(incoming.getContactPhone().trim());
        if (incoming.getContactEmail() != null) existing.setContactEmail(incoming.getContactEmail().trim());
        if (incoming.getCapacity() != null && incoming.getCapacity() > 0) existing.setCapacity(incoming.getCapacity());
        if (incoming.getStatus() != null && !incoming.getStatus().isBlank()) {
            existing.setStatus(incoming.getStatus().trim().toUpperCase());
        }

        return warehouseRepository.save(existing);
    }

    @Transactional
    public Warehouse updateWarehouseStatus(Long id, String status) {
        Warehouse existing = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id " + id));
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Status cannot be empty");
        }
        existing.setStatus(status.trim().toUpperCase());
        return warehouseRepository.save(existing);
    }

    public List<WarehouseStockDTO> getStockByWarehouseId(Long warehouseId) {
        List<WarehouseStock> list = warehouseStockRepository.findByWarehouseId(warehouseId);
        return list.stream().map(this::toStockDTO).collect(Collectors.toList());
    }

    public WarehouseStatsDTO getWarehouseStats() {
        List<Warehouse> warehouses = warehouseRepository.findAll();
        long total = warehouses.size();
        long active = warehouses.stream().filter(w -> "ACTIVE".equalsIgnoreCase(w.getStatus())).count();

        List<WarehouseStock> allStock = warehouseStockRepository.searchStock(null, null, null, null, null, null);
        Set<Long> lowStockWhIds = new HashSet<>();
        for (WarehouseStock s : allStock) {
            if (s.isLowStock() && s.getWarehouse() != null) {
                lowStockWhIds.add(s.getWarehouse().getId());
            }
        }

        return new WarehouseStatsDTO(total, active, lowStockWhIds.size());
    }

    @Transactional(readOnly = true)
    public List<WarehouseStockDTO> getInventoryStock(Long resourceId, Long warehouseId,
                                                    String state, String city,
                                                    String category, String query) {
        String cleanState = (state != null && !state.isBlank() && !"ALL".equalsIgnoreCase(state)) ? state.trim() : null;
        String cleanCity = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city)) ? city.trim() : null;
        String cleanCategory = (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) ? category.trim() : null;
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim() : null;

        return warehouseStockRepository
                .searchStock(resourceId, warehouseId, cleanState, cleanCity, cleanCategory, cleanQuery)
                .stream()
                .map(this::toStockDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PageResponse<WarehouseStockDTO> getInventoryStockPaged(Long resourceId, Long warehouseId,
                                                                  String state, String city,
                                                                  String category, String query,
                                                                  int page, int size) {
        String cleanState = (state != null && !state.isBlank() && !"ALL".equalsIgnoreCase(state)) ? state.trim() : null;
        String cleanCity = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city)) ? city.trim() : null;
        String cleanCategory = (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) ? category.trim() : null;
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim() : null;
        int safeSize = Math.min(Math.max(size, 1), 200);
        return PageResponse.from(
                warehouseStockRepository.searchStockPaged(
                        resourceId, warehouseId, cleanState, cleanCity, cleanCategory, cleanQuery,
                        PageRequest.of(Math.max(page, 0), safeSize)),
                this::toStockDTO, "id", "asc");
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryTransactionDTO> getTransactionsPaged(Long warehouseId, Long resourceId,
                                                                      String transactionType, int page, int size) {
        String cleanType = (transactionType != null && !transactionType.isBlank() && !"ALL".equalsIgnoreCase(transactionType))
                ? transactionType.trim() : null;
        int safeSize = Math.min(Math.max(size, 1), 200);
        return PageResponse.from(
                transactionRepository.searchPaged(warehouseId, resourceId, cleanType, PageRequest.of(Math.max(page, 0), safeSize)),
                InventoryTransactionDTO::fromEntity, "createdAt", "desc");
    }

    @Transactional(readOnly = true)
    public ResourceInventoryStatsDTO getInventoryStats() {
        List<ResourceCatalog> catalog = resourceCatalogRepository.findAll();
        List<WarehouseStock> allStock = warehouseStockRepository.searchStock(null, null, null, null, null, null);
        long totalWarehouses = warehouseRepository.count();

        Map<Long, ResourceInventoryStatsDTO.ResourceSummaryDTO> summaryMap = new LinkedHashMap<>();
        for (ResourceCatalog rc : catalog) {
            summaryMap.put(rc.getId(), new ResourceInventoryStatsDTO.ResourceSummaryDTO(
                    rc.getId(), rc.getName(), rc.getCategory(), rc.getUnit(), 0, 0, 0, 0, 0
            ));
        }

        long lowStockCount = 0;
        for (WarehouseStock s : allStock) {
            ResourceCatalog r = s.getResource();
            if (r == null) continue;
            ResourceInventoryStatsDTO.ResourceSummaryDTO sum = summaryMap.get(r.getId());
            if (sum != null) {
                sum.setTotalQuantity(sum.getTotalQuantity() + s.getTotalQuantity());
                sum.setReservedQuantity(sum.getReservedQuantity() + s.getReservedQuantity());
                sum.setAssignedQuantity(sum.getAssignedQuantity() + s.getAssignedQuantity());
                sum.setAvailableQuantity(sum.getTotalQuantity() - sum.getReservedQuantity());

                if (s.isLowStock()) {
                    sum.setLowStockCount(sum.getLowStockCount() + 1);
                    lowStockCount++;
                }
            }
        }

        return new ResourceInventoryStatsDTO(catalog.size(), totalWarehouses, lowStockCount, new ArrayList<>(summaryMap.values()));
    }

    @Transactional
    public WarehouseStockDTO addStock(Long warehouseId, Long resourceId, long quantity, String performedBy, String notes) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity to add must be greater than zero");
        }
        Warehouse warehouse = warehouseRepository.findById(warehouseId)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id " + warehouseId));
        ResourceCatalog resource = resourceCatalogRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource catalog not found with id " + resourceId));

        WarehouseStock stock = warehouseStockRepository.findByWarehouseIdAndResourceIdForUpdate(warehouseId, resourceId)
                .orElseGet(() -> new WarehouseStock(null, warehouse, resource, 0L, 0L, 0L, 0L, 50L, LocalDateTime.now()));

        long prevQty = stock.getTotalQuantity();
        long updatedQty = prevQty + quantity;
        stock.setTotalQuantity(updatedQty);
        stock.setAvailableQuantity(updatedQty - stock.getReservedQuantity());
        stock.setLastUpdated(LocalDateTime.now());
        WarehouseStock saved = warehouseStockRepository.save(stock);

        // Record InventoryTransaction
        InventoryTransaction tx = new InventoryTransaction(
                warehouse, resource, "STOCK_IN", quantity, prevQty, updatedQty,
                "MANUAL", null, performedBy, notes != null && !notes.isBlank() ? notes : "Added incoming stock"
        );
        transactionRepository.save(tx);

        return toStockDTO(saved);
    }

    @Transactional
    public WarehouseStockDTO adjustStock(Long warehouseId, Long resourceId, long newTotalQuantity, Long minStockLevel, String reason, String performedBy) {
        if (newTotalQuantity < 0) {
            throw new IllegalArgumentException("Total stock quantity cannot be negative");
        }
        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException("A reason is required for inventory adjustment");
        }
        Warehouse warehouse = warehouseRepository.findById(warehouseId)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id " + warehouseId));
        ResourceCatalog resource = resourceCatalogRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource catalog not found with id " + resourceId));

        WarehouseStock stock = warehouseStockRepository.findByWarehouseIdAndResourceIdForUpdate(warehouseId, resourceId)
                .orElseGet(() -> new WarehouseStock(null, warehouse, resource, 0L, 0L, 0L, 0L, 50L, LocalDateTime.now()));

        if (newTotalQuantity < stock.getReservedQuantity()) {
            throw new IllegalArgumentException("Total stock (" + newTotalQuantity + ") cannot be less than reserved quantity (" + stock.getReservedQuantity() + ")");
        }

        long prevQty = stock.getTotalQuantity();
        long diff = Math.abs(newTotalQuantity - prevQty);
        stock.setTotalQuantity(newTotalQuantity);
        stock.setAvailableQuantity(newTotalQuantity - stock.getReservedQuantity());
        if (minStockLevel != null && minStockLevel >= 0) {
            stock.setMinStockLevel(minStockLevel);
        }
        stock.setLastUpdated(LocalDateTime.now());
        WarehouseStock saved = warehouseStockRepository.save(stock);

        // Record InventoryTransaction
        InventoryTransaction tx = new InventoryTransaction(
                warehouse, resource, "STOCK_ADJUSTMENT", diff, prevQty, newTotalQuantity,
                "MANUAL", null, performedBy, reason
        );
        transactionRepository.save(tx);

        return toStockDTO(saved);
    }

    @Transactional(readOnly = true)
    public List<InventoryTransactionDTO> getTransactions(Long warehouseId, Long resourceId, String transactionType) {
        String cleanType = (transactionType != null && !transactionType.isBlank() && !"ALL".equalsIgnoreCase(transactionType))
                ? transactionType.trim() : null;
        List<InventoryTransaction> base;
        if (warehouseId != null) {
            base = transactionRepository.findByWarehouseIdOrderByCreatedAtDesc(warehouseId);
        } else if (resourceId != null) {
            base = transactionRepository.findByResourceIdOrderByCreatedAtDesc(resourceId);
        } else if (cleanType != null) {
            base = transactionRepository.findByTransactionTypeOrderByCreatedAtDesc(cleanType);
        } else {
            base = transactionRepository.findAllByOrderByCreatedAtDesc();
        }
        Stream<InventoryTransaction> stream = base.stream();
        if (warehouseId != null && resourceId != null) {
            stream = stream.filter(t -> t.getResource() != null && Objects.equals(t.getResource().getId(), resourceId));
        }
        if (cleanType != null && (warehouseId != null || resourceId != null)) {
            stream = stream.filter(t -> t.getTransactionType() != null && t.getTransactionType().equalsIgnoreCase(cleanType));
        }
        return stream.map(InventoryTransactionDTO::fromEntity).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public WarehouseManagerDashboardDTO getWarehouseManagerDashboard() {
        WarehouseManagerDashboardDTO dashboard = new WarehouseManagerDashboardDTO();
        List<Warehouse> warehouses = warehouseRepository.findAll();
        List<ResourceCatalog> catalog = resourceCatalogRepository.findAll();
        List<WarehouseStock> allStock = warehouseStockRepository.searchStock(null, null, null, null, null, null);

        dashboard.setTotalWarehouses(warehouses.size());
        dashboard.setTotalResources(catalog.size());

        long totalAvailable = 0;
        long totalReserved = 0;
        long totalDispatched = 0;
        long lowStockAlerts = 0;
        List<WarehouseStockDTO> lowStockItems = new ArrayList<>();

        for (WarehouseStock s : allStock) {
            long avail = s.getTotalQuantity() - s.getReservedQuantity();
            totalAvailable += Math.max(0, avail);
            totalReserved += s.getReservedQuantity();
            totalDispatched += s.getAssignedQuantity();
            if (s.isLowStock()) {
                lowStockAlerts++;
                lowStockItems.add(toStockDTO(s));
            }
        }

        dashboard.setAvailableStock(totalAvailable);
        dashboard.setReservedStock(totalReserved);
        dashboard.setDispatchedResources(totalDispatched);
        dashboard.setLowStockAlerts(lowStockAlerts);
        dashboard.setLowStockItems(lowStockItems);

        // Warehouse summaries
        Map<Long, List<WarehouseStock>> stockByWh = allStock.stream()
                .filter(s -> s.getWarehouse() != null)
                .collect(Collectors.groupingBy(s -> s.getWarehouse().getId()));

        List<WarehouseManagerDashboardDTO.WarehouseStatsSummary> summaries = warehouses.stream().map(w -> {
            List<WarehouseStock> whStock = stockByWh.getOrDefault(w.getId(), Collections.emptyList());
            long totalItems = whStock.stream().mapToLong(WarehouseStock::getTotalQuantity).sum();
            long reserved = whStock.stream().mapToLong(WarehouseStock::getReservedQuantity).sum();
            long available = Math.max(0, totalItems - reserved);
            return new WarehouseManagerDashboardDTO.WarehouseStatsSummary(
                    w.getId(), w.getName(), w.getCity(), w.getState(), w.getStatus(),
                    totalItems, available, reserved
            );
        }).collect(Collectors.toList());
        dashboard.setWarehouseOverview(summaries);

        // Pending requests from Rescue Manager
        List<ResourceRequest> pendingRequests = resourceRequestRepository.findByStatusOrderByRequestedAtDesc(ResourceRequestStatus.PENDING);
        dashboard.setPendingResourceRequests(pendingRequests.size());
        dashboard.setPendingRequests(pendingRequests.stream().limit(10).map(ResourceRequestDTO::fromEntity).collect(Collectors.toList()));

        // Recent transactions
        List<InventoryTransaction> recentTx = transactionRepository.findTop50ByOrderByCreatedAtDesc(PageRequest.of(0, 50));
        dashboard.setRecentTransactions(recentTx.stream().limit(10).map(InventoryTransactionDTO::fromEntity).collect(Collectors.toList()));

        return dashboard;
    }

    @Cacheable("resourceCatalog")
    public List<ResourceCatalog> getAllResourceCatalog() {
        return resourceCatalogRepository.findAll();
    }

    @Cacheable("warehouseStates")
    public List<String> getDistinctStates() {
        return warehouseRepository.findDistinctStates();
    }

    @Cacheable("warehouseCities")
    public List<String> getDistinctCities() {
        return warehouseRepository.findDistinctCities();
    }

    private WarehouseStockDTO toStockDTO(WarehouseStock s) {
        Warehouse w = s.getWarehouse();
        ResourceCatalog r = s.getResource();
        long avail = s.getTotalQuantity() - s.getReservedQuantity();

        return new WarehouseStockDTO(
                s.getId(),
                w != null ? w.getId() : null,
                w != null ? w.getName() : "Unknown Warehouse",
                w != null ? w.getCity() : null,
                w != null ? w.getState() : null,
                r != null ? r.getId() : null,
                r != null ? r.getName() : "Unknown Resource",
                r != null ? r.getCategory() : null,
                r != null ? r.getUnit() : null,
                s.getTotalQuantity(),
                s.getReservedQuantity(),
                s.getAssignedQuantity(),
                avail,
                s.getMinStockLevel(),
                s.getLastUpdated(),
                s.isLowStock()
        );
    }
}
