package com.disaster.repository;

import com.disaster.entity.CaseStudy;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CaseStudyRepository extends JpaRepository<CaseStudy, Long> {
    List<CaseStudy> findByDisasterYear(int year);
    List<CaseStudy> findByDisasterType(String disasterType);
    List<CaseStudy> findByLocationContainingIgnoreCase(String location);
    List<CaseStudy> findByDisasterTypeAndDisasterYearBetween(String disasterType, int yearFrom, int yearTo);
    Optional<CaseStudy> findByDisasterId(Long disasterId);
    List<CaseStudy> findByDisasterIdIn(List<Long> disasterIds);
}
