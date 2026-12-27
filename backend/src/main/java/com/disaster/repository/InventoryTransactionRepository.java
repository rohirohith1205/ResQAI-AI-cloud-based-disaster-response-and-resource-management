package com.disaster.repository;

import com.disaster.entity.InventoryTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {
    @Query("SELECT t FROM InventoryTransaction t LEFT JOIN FETCH t.warehouse LEFT JOIN FETCH t.resource ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findAllByOrderByCreatedAtDesc();

    @Query("SELECT t FROM InventoryTransaction t LEFT JOIN FETCH t.warehouse LEFT JOIN FETCH t.resource WHERE t.warehouse.id = :warehouseId ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findByWarehouseIdOrderByCreatedAtDesc(@Param("warehouseId") Long warehouseId);

    @Query("SELECT t FROM InventoryTransaction t LEFT JOIN FETCH t.warehouse LEFT JOIN FETCH t.resource WHERE t.resource.id = :resourceId ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findByResourceIdOrderByCreatedAtDesc(@Param("resourceId") Long resourceId);

    @Query("SELECT t FROM InventoryTransaction t LEFT JOIN FETCH t.warehouse LEFT JOIN FETCH t.resource WHERE t.transactionType = :transactionType ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findByTransactionTypeOrderByCreatedAtDesc(@Param("transactionType") String transactionType);

    // Use Pageable to safely limit to 50 rows - avoids invalid JPQL LIMIT syntax
    @Query("SELECT t FROM InventoryTransaction t LEFT JOIN FETCH t.warehouse LEFT JOIN FETCH t.resource ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findTop50ByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"warehouse", "resource"})
    @Query("SELECT t FROM InventoryTransaction t WHERE " +
           "(:warehouseId IS NULL OR t.warehouse.id = :warehouseId) AND " +
           "(:resourceId IS NULL OR t.resource.id = :resourceId) AND " +
           "(:transactionType IS NULL OR LOWER(t.transactionType) = LOWER(CAST(:transactionType AS string))) " +
           "ORDER BY t.createdAt DESC")
    Page<InventoryTransaction> searchPaged(@Param("warehouseId") Long warehouseId,
                                           @Param("resourceId") Long resourceId,
                                           @Param("transactionType") String transactionType,
                                           Pageable pageable);
}
