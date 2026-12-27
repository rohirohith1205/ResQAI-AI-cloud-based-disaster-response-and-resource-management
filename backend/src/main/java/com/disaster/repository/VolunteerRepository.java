package com.disaster.repository;

import com.disaster.entity.Volunteer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface VolunteerRepository extends JpaRepository<Volunteer, Long> {
    List<Volunteer> findByAvailableTrue();
    List<Volunteer> findByAssignedDisasterId(Long disasterId);
    Optional<Volunteer> findByVolunteerId(String volunteerId);
    boolean existsByVolunteerId(String volunteerId);
    List<Volunteer> findAllByOrderByIdAsc();
    long countByAvailableTrue();

    @Query("SELECT v FROM Volunteer v LEFT JOIN FETCH v.assignedDisaster")
    List<Volunteer> findAllWithAssignedDisaster();

    @Query("SELECT v FROM Volunteer v WHERE " +
           "(:search IS NULL OR LOWER(v.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           " OR LOWER(v.volunteerId) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           " OR LOWER(v.email) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) AND " +
           "(:specialization IS NULL OR LOWER(v.specialization) = LOWER(CAST(:specialization AS string))) AND " +
           "(:available IS NULL OR v.available = :available) " +
           "ORDER BY v.id ASC")
    Page<Volunteer> searchPaged(@Param("search") String search,
                                @Param("specialization") String specialization,
                                @Param("available") Boolean available,
                                Pageable pageable);
}
