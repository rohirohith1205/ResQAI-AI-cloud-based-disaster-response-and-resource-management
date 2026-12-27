package com.disaster.repository;

import com.disaster.entity.ResourceRequest;
import com.disaster.enums.ResourceRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ResourceRequestRepository extends JpaRepository<ResourceRequest, Long> {
    @Query("SELECT DISTINCT r FROM ResourceRequest r LEFT JOIN FETCH r.mission LEFT JOIN FETCH r.resource LEFT JOIN FETCH r.requestedBy LEFT JOIN FETCH r.warehouse ORDER BY r.requestedAt DESC")
    List<ResourceRequest> findAllByOrderByRequestedAtDesc();

    @Query("SELECT DISTINCT r FROM ResourceRequest r LEFT JOIN FETCH r.mission LEFT JOIN FETCH r.resource LEFT JOIN FETCH r.requestedBy LEFT JOIN FETCH r.warehouse WHERE r.requestedBy.id = :userId ORDER BY r.requestedAt DESC")
    List<ResourceRequest> findByRequestedByIdOrderByRequestedAtDesc(@Param("userId") Long userId);

    @Query("SELECT DISTINCT r FROM ResourceRequest r LEFT JOIN FETCH r.mission LEFT JOIN FETCH r.resource LEFT JOIN FETCH r.requestedBy LEFT JOIN FETCH r.warehouse WHERE r.status = :status ORDER BY r.requestedAt DESC")
    List<ResourceRequest> findByStatusOrderByRequestedAtDesc(@Param("status") ResourceRequestStatus status);

    @Query("SELECT DISTINCT r FROM ResourceRequest r LEFT JOIN FETCH r.mission LEFT JOIN FETCH r.resource LEFT JOIN FETCH r.requestedBy LEFT JOIN FETCH r.warehouse WHERE r.mission.id IN :missionIds ORDER BY r.requestedAt DESC")
    List<ResourceRequest> findByMissionIdIn(@Param("missionIds") List<Long> missionIds);
}
