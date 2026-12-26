package com.disaster;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.task.scheduling.enabled=false")
@AutoConfigureMockMvc
class HospitalShelterManagerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String login(String username, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("username", username, "password", password));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void hospitalManagerLoginDashboardAndIsolation() throws Exception {
        String token = login("hospital_manager", "hospital123");
        assertNotNull(token);

        mockMvc.perform(get("/api/hospitals/operations/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hospitals").isArray());

        mockMvc.perform(get("/api/missions/incoming/hospitals")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Cross-role isolation
        mockMvc.perform(get("/api/shelters/operations/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/warehouses/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void shelterManagerLoginDashboardAndIsolation() throws Exception {
        String token = login("shelter_manager", "shelter123");
        assertNotNull(token);

        mockMvc.perform(get("/api/shelters/operations/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shelters").isArray());

        mockMvc.perform(get("/api/missions/incoming/shelters")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Cross-role isolation
        mockMvc.perform(get("/api/hospitals/operations/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/warehouses/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void managerCanSubmitSupplyRequestWithoutMission() throws Exception {
        String hospitalToken = login("hospital_manager", "hospital123");

        MvcResult catRes = mockMvc.perform(get("/api/resources/catalog")
                        .header("Authorization", "Bearer " + hospitalToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode catalog = objectMapper.readTree(catRes.getResponse().getContentAsString());
        assertTrue(catalog.isArray() && catalog.size() > 0);
        long resourceId = catalog.get(0).get("id").asLong();

        String reqBody = objectMapper.writeValueAsString(java.util.Map.of(
                "resourceId", resourceId,
                "quantity", 5,
                "priority", "HIGH",
                "deliveryLocation", "City General Hospital",
                "description", "Urgent medical kits"
        ));

        mockMvc.perform(post("/api/resource-requests")
                        .header("Authorization", "Bearer " + hospitalToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.deliveryLocation").value("City General Hospital"));
    }
}
