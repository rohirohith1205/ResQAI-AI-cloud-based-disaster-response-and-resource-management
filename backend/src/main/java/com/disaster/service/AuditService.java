package com.disaster.service;

import com.disaster.dto.AuditLogDTO;
import com.disaster.dto.PageResponse;
import com.disaster.entity.AuditLog;
import com.disaster.repository.AuditLogRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditService {
    private final AuditLogRepository auditLogRepository;
    
    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }
    
    public void log(String action, String entityType, Long entityId, String performedBy, String details) {
        AuditLog log = AuditLog.builder()
            .action(action)
            .entityType(entityType)
            .entityId(entityId)
            .performedBy(performedBy)
            .details(details)
            .timestamp(LocalDateTime.now())
            .build();
        auditLogRepository.save(log);
    }
    
    @Transactional(readOnly = true)
    public List<AuditLogDTO> getAll() {
        return auditLogRepository.findAllByOrderByTimestampDesc()
            .stream().map(AuditLogDTO::fromEntity).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogDTO> getPaged(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 200);
        return PageResponse.from(
                auditLogRepository.findAllByOrderByTimestampDesc(PageRequest.of(Math.max(page, 0), safeSize)),
                AuditLogDTO::fromEntity, "timestamp", "desc");
    }
    
    public List<AuditLogDTO> getByUser(String username) {
        return auditLogRepository.findByPerformedByOrderByTimestampDesc(username)
            .stream().map(AuditLogDTO::fromEntity).toList();
    }
}
