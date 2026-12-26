package com.disaster.config;

import com.disaster.entity.Volunteer;
import com.disaster.repository.VolunteerRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

@Component
@Order(2)
public class VolunteerDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(VolunteerDataSeeder.class);

    private final VolunteerRepository volunteerRepository;
    private final ObjectMapper objectMapper;

    public VolunteerDataSeeder(VolunteerRepository volunteerRepository, ObjectMapper objectMapper) {
        this.volunteerRepository = volunteerRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) {
        try {
            // Clean up any old un-indexed legacy volunteer records without a volunteerId
            List<Volunteer> legacy = volunteerRepository.findAll().stream()
                    .filter(v -> v.getVolunteerId() == null || v.getVolunteerId().isBlank())
                    .toList();
            if (!legacy.isEmpty()) {
                volunteerRepository.deleteAll(legacy);
                log.info("Cleaned up {} legacy volunteer records without volunteerId", legacy.size());
            }

            ClassPathResource resource = new ClassPathResource("data/volunteers.json");
            if (!resource.exists()) {
                log.warn("Volunteers dataset file data/volunteers.json not found on classpath");
                return;
            }

            try (InputStream is = resource.getInputStream()) {
                List<Map<String, Object>> records = objectMapper.readValue(is, new TypeReference<>() {});
                int added = 0;

                for (Map<String, Object> r : records) {
                    String vId = (String) r.get("volunteerId");
                    if (vId == null || volunteerRepository.existsByVolunteerId(vId)) {
                        continue;
                    }

                    Volunteer v = new Volunteer();
                    v.setVolunteerId(vId);
                    v.setName((String) r.get("name"));
                    if (r.get("age") instanceof Number num) {
                        v.setAge(num.intValue());
                    }
                    v.setGender((String) r.get("gender"));
                    v.setSpecialization((String) r.get("specialization"));

                    Object skillsObj = r.get("skills");
                    if (skillsObj instanceof List<?> list) {
                        v.setSkills(String.join(", ", list.stream().map(Object::toString).toList()));
                    } else if (skillsObj instanceof String s) {
                        v.setSkills(s);
                    }

                    v.setExperience((String) r.get("experience"));

                    String availability = (String) r.get("availability");
                    v.setAvailability(availability != null ? availability : "Available");
                    v.setAvailable(!"Unavailable".equalsIgnoreCase(availability));

                    String status = (String) r.get("status");
                    v.setStatus(status != null ? status : "Active");

                    // Generate consistent contact info
                    String cleanName = v.getName() != null ? v.getName().toLowerCase().replace(" ", ".") : "volunteer";
                    v.setEmail(cleanName + "." + vId.toLowerCase() + "@resq.org");
                    try {
                        int num = Integer.parseInt(vId.replaceAll("[^0-9]", ""));
                        v.setPhone("+91 98" + String.format("%08d", num));
                    } catch (Exception e) {
                        v.setPhone("+91 98765 00000");
                    }

                    v.setLatitude(20.5937);
                    v.setLongitude(78.9629);

                    volunteerRepository.save(v);
                    added++;
                }

                if (added > 0) {
                    long total = volunteerRepository.count();
                    long available = volunteerRepository.findByAvailableTrue().size();
                    long unavailable = total - available;
                    log.info("Successfully imported {} new volunteer records. Total: {}, Available: {}, Unavailable: {}",
                            added, total, available, unavailable);
                }
            }
        } catch (Exception e) {
            log.error("Failed to seed volunteer dataset: {}", e.getMessage(), e);
        }
    }
}

