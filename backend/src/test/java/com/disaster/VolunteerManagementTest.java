package com.disaster;

import com.disaster.config.VolunteerDataSeeder;
import com.disaster.dto.VolunteerDTO;
import com.disaster.entity.Volunteer;
import com.disaster.repository.VolunteerRepository;
import com.disaster.service.VolunteerService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class VolunteerManagementTest {

    @Autowired
    private VolunteerRepository volunteerRepository;

    @Autowired
    private VolunteerService volunteerService;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        VolunteerDataSeeder seeder = new VolunteerDataSeeder(volunteerRepository, objectMapper);
        seeder.run();
    }

    @Test
    void testVolunteerCounts() {
        List<VolunteerDTO> all = volunteerService.getAll();
        assertEquals(153, all.size(), "Total volunteers must be 153");

        long available = all.stream().filter(v -> "Available".equalsIgnoreCase(v.getAvailability())).count();
        long unavailable = all.stream().filter(v -> "Unavailable".equalsIgnoreCase(v.getAvailability())).count();

        assertEquals(107, available, "Available volunteers must be 107");
        assertEquals(46, unavailable, "Unavailable volunteers must be 46");
    }

    @Test
    void testSearchAndFilter() {
        // Search by name
        List<VolunteerDTO> searchName = volunteerService.getAll("Arjun", null, null);
        assertFalse(searchName.isEmpty());
        assertTrue(searchName.stream().anyMatch(v -> v.getName().contains("Arjun")));

        // Search by Volunteer ID
        List<VolunteerDTO> searchId = volunteerService.getAll("VOL001", null, null);
        assertEquals(1, searchId.size());
        assertEquals("VOL001", searchId.get(0).getVolunteerId());

        // Filter by Specialization
        List<VolunteerDTO> firstAid = volunteerService.getAll(null, "First Aid", null);
        assertFalse(firstAid.isEmpty());
        assertTrue(firstAid.stream().allMatch(v -> "First Aid".equalsIgnoreCase(v.getSpecialization())));

        // Filter by Availability
        List<VolunteerDTO> availOnly = volunteerService.getAll(null, null, "Available");
        assertEquals(107, availOnly.size());

        List<VolunteerDTO> unavailOnly = volunteerService.getAll(null, null, "Unavailable");
        assertEquals(46, unavailOnly.size());
    }

    @Test
    void testAddAndEditVolunteer() {
        VolunteerDTO newVol = new VolunteerDTO();
        newVol.setVolunteerId("VOL999");
        newVol.setName("Test Volunteer");
        newVol.setAge(28);
        newVol.setGender("Female");
        newVol.setSpecialization("First Aid");
        newVol.setSkills(List.of("First Aid", "CPR"));
        newVol.setExperience("Intermediate");
        newVol.setAvailability("Available");
        newVol.setStatus("Active");

        VolunteerDTO created = volunteerService.create(newVol);
        assertNotNull(created.getId());
        assertEquals("VOL999", created.getVolunteerId());

        // Edit
        created.setName("Updated Test Volunteer");
        created.setAvailability("Unavailable");
        VolunteerDTO updated = volunteerService.update(created.getId(), created);
        assertEquals("Updated Test Volunteer", updated.getName());
        assertEquals("Unavailable", updated.getAvailability());

        // Clean up
        volunteerService.delete(created.getId());
    }
}

