package com.disaster.repository;

import com.disaster.entity.FireStation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FireStationRepository extends JpaRepository<FireStation, Long> {

    List<FireStation> findByCityIgnoreCase(String city);

    List<FireStation> findByStateIgnoreCase(String state);

    List<FireStation> findByStatusIgnoreCase(String status);

    @Query("SELECT DISTINCT f.state FROM FireStation f WHERE f.state IS NOT NULL ORDER BY f.state ASC")
    List<String> findDistinctStates();

    @Query("SELECT DISTINCT f.city FROM FireStation f WHERE f.city IS NOT NULL ORDER BY f.city ASC")
    List<String> findDistinctCities();

    @Query("SELECT f FROM FireStation f WHERE " +
           "(:state IS NULL OR LOWER(f.state) = LOWER(:state)) AND " +
           "(:city IS NULL OR LOWER(f.city) = LOWER(:city)) AND " +
           "(:status IS NULL OR LOWER(f.status) = LOWER(:status)) AND " +
           "(:query IS NULL OR LOWER(f.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(f.address) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<FireStation> searchStations(@Param("state") String state,
                                     @Param("city") String city,
                                     @Param("status") String status,
                                     @Param("query") String query);
}
