package com.disaster.service;

import com.disaster.dto.ResourceInventoryStatsDTO;
import com.disaster.dto.WarehouseStatsDTO;
import com.disaster.dto.WarehouseStockDTO;
import com.disaster.entity.ResourceCatalog;
import com.disaster.entity.Warehouse;
import com.disaster.entity.WarehouseStock;
import com.disaster.repository.ResourceCatalogRepository;
import com.disaster.repository.WarehouseRepository;
import com.disaster.repository.WarehouseStockRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;
    private final ResourceCatalogRepository resourceCatalogRepository;
    private final WarehouseStockRepository warehouseStockRepository;

    public WarehouseService(WarehouseRepository warehouseRepository,
                            ResourceCatalogRepository resourceCatalogRepository,
                            WarehouseStockRepository warehouseStockRepository) {
        this.warehouseRepository = warehouseRepository;
        this.resourceCatalogRepository = resourceCatalogRepository;
        this.warehouseStockRepository = warehouseStockRepository;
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

    public List<WarehouseStockDTO> getStockByWarehouseId(Long warehouseId) {
        List<WarehouseStock> list = warehouseStockRepository.findByWarehouseId(warehouseId);
        return list.stream().map(this::toStockDTO).collect(Collectors.toList());
    }

    public WarehouseStatsDTO getWarehouseStats() {
        List<Warehouse> warehouses = warehouseRepository.findAll();
        long total = warehouses.size();
        long active = warehouses.stream().filter(w -> "ACTIVE".equalsIgnoreCase(w.getStatus())).count();

        List<WarehouseStock> allStock = warehouseStockRepository.findAll();
        Set<Long> lowStockWhIds = new HashSet<>();
        for (WarehouseStock s : allStock) {
            if (s.isLowStock() && s.getWarehouse() != null) {
                lowStockWhIds.add(s.getWarehouse().getId());
            }
        }

        return new WarehouseStatsDTO(total, active, lowStockWhIds.size());
    }

    public List<WarehouseStockDTO> getInventoryStock(Long resourceId, Long warehouseId,
                                                    String state, String city,
                                                    String category, String query) {
        String cleanState = (state != null && !state.isBlank() && !"ALL".equalsIgnoreCase(state)) ? state.trim().toLowerCase() : null;
        String cleanCity = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city)) ? city.trim().toLowerCase() : null;
        String cleanCategory = (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) ? category.trim().toLowerCase() : null;
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim().toLowerCase() : null;

        List<WarehouseStock> all = warehouseStockRepository.findAll();
        Stream<WarehouseStock> stream = all.stream();

        if (resourceId != null) {
            stream = stream.filter(s -> s.getResource() != null && Objects.equals(s.getResource().getId(), resourceId));
        }
        if (warehouseId != null) {
            stream = stream.filter(s -> s.getWarehouse() != null && Objects.equals(s.getWarehouse().getId(), warehouseId));
        }
        if (cleanState != null) {
            stream = stream.filter(s -> s.getWarehouse() != null && s.getWarehouse().getState() != null && s.getWarehouse().getState().toLowerCase().contains(cleanState));
        }
        if (cleanCity != null) {
            stream = stream.filter(s -> s.getWarehouse() != null && s.getWarehouse().getCity() != null && s.getWarehouse().getCity().toLowerCase().contains(cleanCity));
        }
        if (cleanCategory != null) {
            stream = stream.filter(s -> s.getResource() != null && s.getResource().getCategory() != null && s.getResource().getCategory().equalsIgnoreCase(cleanCategory));
        }
        if (cleanQuery != null) {
            stream = stream.filter(s -> {
                boolean resMatch = s.getResource() != null && s.getResource().getName() != null && s.getResource().getName().toLowerCase().contains(cleanQuery);
                boolean whMatch = s.getWarehouse() != null && s.getWarehouse().getName() != null && s.getWarehouse().getName().toLowerCase().contains(cleanQuery);
                return resMatch || whMatch;
            });
        }

        return stream.map(this::toStockDTO).collect(Collectors.toList());
    }

    public ResourceInventoryStatsDTO getInventoryStats() {
        List<ResourceCatalog> catalog = resourceCatalogRepository.findAll();
        List<WarehouseStock> allStock = warehouseStockRepository.findAll();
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
                sum.setAvailableQuantity(sum.getTotalQuantity() - sum.getReservedQuantity() - sum.getAssignedQuantity());

                if (s.isLowStock()) {
                    sum.setLowStockCount(sum.getLowStockCount() + 1);
                    lowStockCount++;
                }
            }
        }

        return new ResourceInventoryStatsDTO(catalog.size(), totalWarehouses, lowStockCount, new ArrayList<>(summaryMap.values()));
    }

    public List<ResourceCatalog> getAllResourceCatalog() {
        return resourceCatalogRepository.findAll();
    }

    public List<String> getDistinctStates() {
        return warehouseRepository.findAll().stream()
                .map(Warehouse::getState)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }

    public List<String> getDistinctCities() {
        return warehouseRepository.findAll().stream()
                .map(Warehouse::getCity)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(c -> !c.isEmpty())
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }

    private WarehouseStockDTO toStockDTO(WarehouseStock s) {
        Warehouse w = s.getWarehouse();
        ResourceCatalog r = s.getResource();
        long avail = s.getTotalQuantity() - s.getReservedQuantity() - s.getAssignedQuantity();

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
                s.getLastUpdated(),
                s.isLowStock()
        );
    }
}
