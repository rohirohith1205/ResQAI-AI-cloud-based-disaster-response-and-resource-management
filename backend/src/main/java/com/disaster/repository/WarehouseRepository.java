package com.disaster.repository;

import com.disaster.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {

    List<Warehouse> findByCityIgnoreCase(String city);

    List<Warehouse> findByStateIgnoreCase(String state);

    List<Warehouse> findByStatusIgnoreCase(String status);

    @Query("SELECT DISTINCT w.state FROM Warehouse w WHERE w.state IS NOT NULL ORDER BY w.state ASC")
    List<String> findDistinctStates();

    @Query("SELECT DISTINCT w.city FROM Warehouse w WHERE w.city IS NOT NULL ORDER BY w.city ASC")
    List<String> findDistinctCities();

    @Query("SELECT w FROM Warehouse w WHERE " +
           "(:state IS NULL OR LOWER(w.state) = LOWER(:state)) AND " +
           "(:city IS NULL OR LOWER(w.city) = LOWER(:city)) AND " +
           "(:status IS NULL OR LOWER(w.status) = LOWER(:status)) AND " +
           "(:query IS NULL OR LOWER(w.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(w.address) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<Warehouse> searchWarehouses(@Param("state") String state,
                                     @Param("city") String city,
                                     @Param("status") String status,
                                     @Param("query") String query);
}
