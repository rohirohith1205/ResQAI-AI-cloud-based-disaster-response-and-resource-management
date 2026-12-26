package com.disaster.service;

import com.disaster.dto.PageResponse;
import com.disaster.dto.VolunteerDTO;
import com.disaster.entity.Volunteer;
import com.disaster.entity.Disaster;
import com.disaster.exception.ResourceNotFoundException;
import com.disaster.repository.VolunteerRepository;
import com.disaster.repository.DisasterRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Stream;

@Service
public class VolunteerService {
    private final VolunteerRepository volunteerRepository;
    private final DisasterRepository disasterRepository;

    public VolunteerService(VolunteerRepository volunteerRepository, DisasterRepository disasterRepository) {
        this.volunteerRepository = volunteerRepository;
        this.disasterRepository = disasterRepository;
    }

    @Transactional(readOnly = true)
    public List<VolunteerDTO> getAll() {
        return volunteerRepository.findAllByOrderByIdAsc().stream()
                .map(VolunteerDTO::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VolunteerDTO> getAll(String search, String specialization, String availability) {
        List<Volunteer> all = volunteerRepository.findAllByOrderByIdAsc();
        Stream<Volunteer> stream = all.stream();

        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            stream = stream.filter(v ->
                    (v.getName() != null && v.getName().toLowerCase().contains(q)) ||
                    (v.getVolunteerId() != null && v.getVolunteerId().toLowerCase().contains(q)) ||
                    (v.getEmail() != null && v.getEmail().toLowerCase().contains(q))
            );
        }

        if (specialization != null && !specialization.isBlank() && !"ALL".equalsIgnoreCase(specialization)) {
            String spec = specialization.trim().toLowerCase();
            stream = stream.filter(v -> v.getSpecialization() != null && v.getSpecialization().toLowerCase().equals(spec));
        }

        if (availability != null && !availability.isBlank() && !"ALL".equalsIgnoreCase(availability)) {
            String avail = availability.trim().toLowerCase();
            if ("available".equals(avail)) {
                stream = stream.filter(Volunteer::isAvailable);
            } else if ("unavailable".equals(avail)) {
                stream = stream.filter(v -> !v.isAvailable());
            }
        }

        return stream.map(VolunteerDTO::fromEntity).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<VolunteerDTO> getPaged(String search, String specialization, String availability, int page, int size) {
        String cleanSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        String cleanSpec = (specialization != null && !specialization.isBlank() && !"ALL".equalsIgnoreCase(specialization))
                ? specialization.trim() : null;
        Boolean availBool = null;
        if (availability != null && !availability.isBlank() && !"ALL".equalsIgnoreCase(availability)) {
            if ("available".equalsIgnoreCase(availability.trim())) availBool = Boolean.TRUE;
            else if ("unavailable".equalsIgnoreCase(availability.trim())) availBool = Boolean.FALSE;
        }
        int safeSize = Math.min(Math.max(size, 1), 200);
        Page<Volunteer> result = volunteerRepository.searchPaged(cleanSearch, cleanSpec, availBool, PageRequest.of(Math.max(page, 0), safeSize));
        return PageResponse.from(result, VolunteerDTO::fromEntity, "id", "asc");
    }

    @Transactional(readOnly = true)
    public VolunteerDTO getById(Long id) {
        return VolunteerDTO.fromEntity(volunteerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer not found with id " + id)));
    }

    @Transactional(readOnly = true)
    public VolunteerDTO getByVolunteerId(String volunteerId) {
        return VolunteerDTO.fromEntity(volunteerRepository.findByVolunteerId(volunteerId)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer not found with volunteerId " + volunteerId)));
    }

    @Transactional
    public VolunteerDTO create(VolunteerDTO dto) {
        Volunteer v = new Volunteer();
        mapDtoToEntity(dto, v);

        // Ensure unique volunteerId if not provided
        if (v.getVolunteerId() == null || v.getVolunteerId().isBlank()) {
            long count = volunteerRepository.count() + 1;
            String generatedId = String.format("VOL%03d", count);
            while (volunteerRepository.existsByVolunteerId(generatedId)) {
                count++;
                generatedId = String.format("VOL%03d", count);
            }
            v.setVolunteerId(generatedId);
        }

        return VolunteerDTO.fromEntity(volunteerRepository.save(v));
    }

    @Transactional
    public VolunteerDTO update(Long id, VolunteerDTO dto) {
        Volunteer v = volunteerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Volunteer not found with id " + id));

        mapDtoToEntity(dto, v);

        if (dto.getAssignedDisasterId() != null) {
            Disaster d = disasterRepository.findById(dto.getAssignedDisasterId()).orElse(null);
            v.setAssignedDisaster(d);
        }

        return VolunteerDTO.fromEntity(volunteerRepository.save(v));
    }

    @Transactional
    public void delete(Long id) {
        volunteerRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<VolunteerDTO> getAvailable() {
        return volunteerRepository.findByAvailableTrue().stream().map(VolunteerDTO::fromEntity).toList();
    }

    private void mapDtoToEntity(VolunteerDTO dto, Volunteer v) {
        if (dto.getVolunteerId() != null && !dto.getVolunteerId().isBlank()) {
            v.setVolunteerId(dto.getVolunteerId().trim());
        }
        v.setName(dto.getName());
        v.setAge(dto.getAge());
        v.setGender(dto.getGender());
        v.setSpecialization(dto.getSpecialization());

        if (dto.getSkills() != null && !dto.getSkills().isEmpty()) {
            v.setSkills(String.join(", ", dto.getSkills()));
        } else if (dto.getSkillsAsString() != null && !dto.getSkillsAsString().isBlank()) {
            v.setSkills(dto.getSkillsAsString());
        }

        v.setExperience(dto.getExperience());

        String avail = dto.getAvailability();
        if (avail != null && !avail.isBlank()) {
            v.setAvailability(avail);
            v.setAvailable(!"Unavailable".equalsIgnoreCase(avail));
        } else {
            v.setAvailable(dto.isAvailable());
            v.setAvailability(dto.isAvailable() ? "Available" : "Unavailable");
        }

        v.setStatus(dto.getStatus() != null && !dto.getStatus().isBlank() ? dto.getStatus() : "Active");
        v.setEmail(dto.getEmail());
        v.setPhone(dto.getPhone());
        v.setAttended(dto.isAttended());

        if (dto.getLatitude() != 0) v.setLatitude(dto.getLatitude());
        if (dto.getLongitude() != 0) v.setLongitude(dto.getLongitude());
    }
}
