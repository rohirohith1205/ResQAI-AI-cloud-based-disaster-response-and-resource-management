package com.disaster.service;

import com.disaster.dto.FireStationStatsDTO;
import com.disaster.entity.FireStation;
import com.disaster.repository.FireStationRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class FireStationService {

    private final FireStationRepository fireStationRepository;

    public FireStationService(FireStationRepository fireStationRepository) {
        this.fireStationRepository = fireStationRepository;
    }

    public List<FireStation> getAllStations(String state, String city, String status, String query) {
        List<FireStation> all = fireStationRepository.findAll();

        String cleanState = (state != null && !state.isBlank() && !"ALL".equalsIgnoreCase(state)) ? state.trim().toLowerCase() : null;
        String cleanCity = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city)) ? city.trim().toLowerCase() : null;
        String cleanStatus = (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) ? status.trim().toLowerCase() : null;
        String cleanQuery = (query != null && !query.isBlank()) ? query.trim().toLowerCase() : null;

        if (cleanState == null && cleanCity == null && cleanStatus == null && cleanQuery == null) {
            return all;
        }

        return all.stream().filter(f -> {
            if (cleanState != null && (f.getState() == null || !f.getState().toLowerCase().contains(cleanState))) {
                return false;
            }
            if (cleanCity != null && (f.getCity() == null || !f.getCity().toLowerCase().contains(cleanCity))) {
                return false;
            }
            if (cleanStatus != null && (f.getStatus() == null || !f.getStatus().equalsIgnoreCase(cleanStatus))) {
                return false;
            }
            if (cleanQuery != null) {
                boolean nameMatch = f.getName() != null && f.getName().toLowerCase().contains(cleanQuery);
                boolean addressMatch = f.getAddress() != null && f.getAddress().toLowerCase().contains(cleanQuery);
                if (!nameMatch && !addressMatch) {
                    return false;
                }
            }
            return true;
        }).collect(Collectors.toList());
    }

    public Optional<FireStation> getStationById(Long id) {
        return fireStationRepository.findById(id);
    }

    public FireStationStatsDTO getStats() {
        List<FireStation> all = fireStationRepository.findAll();
        long totalStations = all.size();
        long totalEngines = 0;
        long availEngines = 0;
        long unavailable = 0;

        for (FireStation fs : all) {
            totalEngines += fs.getFireEngines();
            availEngines += fs.getAvailableFireEngines();
            if (!"OPERATIONAL".equalsIgnoreCase(fs.getStatus()) || fs.getAvailableFireEngines() == 0) {
                unavailable++;
            }
        }

        return new FireStationStatsDTO(totalStations, totalEngines, availEngines, unavailable);
    }

    @Cacheable("fireStationStates")
    public List<String> getDistinctStates() {
        return fireStationRepository.findAll().stream()
                .map(FireStation::getState)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }

    @Cacheable("fireStationCities")
    public List<String> getDistinctCities() {
        return fireStationRepository.findAll().stream()
                .map(FireStation::getCity)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(c -> !c.isEmpty())
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }
}
