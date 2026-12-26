package com.disaster.repository;

import com.disaster.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findAllByOrderByTimestampDesc();
    List<AuditLog> findByPerformedByOrderByTimestampDesc(String username);

    Page<AuditLog> findAllByOrderByTimestampDesc(Pageable pageable);

    /** Paginated recent audit logs — avoids full table scan. */
    @Query("SELECT a FROM AuditLog a ORDER BY a.timestamp DESC")
    List<AuditLog> findLatest(Pageable pageable);
}
