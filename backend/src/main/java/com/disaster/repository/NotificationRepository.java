package com.disaster.repository;

import com.disaster.entity.Notification;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Notification> findByUserIdAndReadFalseOrderByCreatedAtDesc(Long userId);
    long countByUserIdAndReadFalse(Long userId);
    List<Notification> findAllByOrderByCreatedAtDesc();
    boolean existsByTitle(String title);

    /** Paginated latest notifications — avoids full table scan. */
    @Query("SELECT n FROM Notification n ORDER BY n.createdAt DESC")
    List<Notification> findLatest(Pageable pageable);

    /** Count unread across all users without loading rows. */
    long countByReadFalse();
}
