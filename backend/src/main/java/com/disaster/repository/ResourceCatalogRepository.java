package com.disaster.repository;

import com.disaster.entity.ResourceCatalog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResourceCatalogRepository extends JpaRepository<ResourceCatalog, Long> {
    List<ResourceCatalog> findByCategoryIgnoreCase(String category);
}
