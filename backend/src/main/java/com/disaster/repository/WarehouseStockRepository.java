package com.disaster.repository;

import com.disaster.entity.WarehouseStock;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseStockRepository extends JpaRepository<WarehouseStock, Long> {

    List<WarehouseStock> findByWarehouseId(Long warehouseId);

    List<WarehouseStock> findByResourceId(Long resourceId);

    Optional<WarehouseStock> findByWarehouseIdAndResourceId(Long warehouseId, Long resourceId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ws FROM WarehouseStock ws WHERE ws.warehouse.id = :warehouseId AND ws.resource.id = :resourceId")
    Optional<WarehouseStock> findByWarehouseIdAndResourceIdForUpdate(@Param("warehouseId") Long warehouseId, @Param("resourceId") Long resourceId);

    @Query("SELECT ws FROM WarehouseStock ws JOIN FETCH ws.warehouse w JOIN FETCH ws.resource r")
    List<WarehouseStock> findAllWithWarehouseAndResource();

    @Query("SELECT ws FROM WarehouseStock ws JOIN FETCH ws.warehouse w JOIN FETCH ws.resource r WHERE " +
           "(:resourceId IS NULL OR r.id = :resourceId) AND " +
           "(:warehouseId IS NULL OR w.id = :warehouseId) AND " +
           "(:state IS NULL OR LOWER(w.state) = LOWER(CAST(:state AS string))) AND " +
           "(:city IS NULL OR LOWER(w.city) = LOWER(CAST(:city AS string))) AND " +
           "(:category IS NULL OR LOWER(r.category) = LOWER(CAST(:category AS string))) AND " +
           "(:query IS NULL OR LOWER(r.name) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR LOWER(w.name) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')))")
    List<WarehouseStock> searchStock(@Param("resourceId") Long resourceId,
                                     @Param("warehouseId") Long warehouseId,
                                     @Param("state") String state,
                                     @Param("city") String city,
                                     @Param("category") String category,
                                     @Param("query") String query);

    @EntityGraph(attributePaths = {"warehouse", "resource"})
    @Query("SELECT ws FROM WarehouseStock ws WHERE " +
           "(:resourceId IS NULL OR ws.resource.id = :resourceId) AND " +
           "(:warehouseId IS NULL OR ws.warehouse.id = :warehouseId) AND " +
           "(:state IS NULL OR LOWER(ws.warehouse.state) = LOWER(CAST(:state AS string))) AND " +
           "(:city IS NULL OR LOWER(ws.warehouse.city) = LOWER(CAST(:city AS string))) AND " +
           "(:category IS NULL OR LOWER(ws.resource.category) = LOWER(CAST(:category AS string))) AND " +
           "(:query IS NULL OR LOWER(ws.resource.name) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR LOWER(ws.warehouse.name) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
           "ORDER BY ws.id ASC")
    Page<WarehouseStock> searchStockPaged(@Param("resourceId") Long resourceId,
                                          @Param("warehouseId") Long warehouseId,
                                          @Param("state") String state,
                                          @Param("city") String city,
                                          @Param("category") String category,
                                          @Param("query") String query,
                                          Pageable pageable);
}
