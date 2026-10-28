package com.disaster.repository;

import com.disaster.entity.WarehouseStock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseStockRepository extends JpaRepository<WarehouseStock, Long> {

    List<WarehouseStock> findByWarehouseId(Long warehouseId);

    List<WarehouseStock> findByResourceId(Long resourceId);

    @Query("SELECT ws FROM WarehouseStock ws JOIN FETCH ws.warehouse w JOIN FETCH ws.resource r WHERE " +
           "(:resourceId IS NULL OR r.id = :resourceId) AND " +
           "(:warehouseId IS NULL OR w.id = :warehouseId) AND " +
           "(:state IS NULL OR LOWER(w.state) = LOWER(:state)) AND " +
           "(:city IS NULL OR LOWER(w.city) = LOWER(:city)) AND " +
           "(:category IS NULL OR LOWER(r.category) = LOWER(:category)) AND " +
           "(:query IS NULL OR LOWER(r.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(w.name) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<WarehouseStock> searchStock(@Param("resourceId") Long resourceId,
                                     @Param("warehouseId") Long warehouseId,
                                     @Param("state") String state,
                                     @Param("city") String city,
                                     @Param("category") String category,
                                     @Param("query") String query);
}
