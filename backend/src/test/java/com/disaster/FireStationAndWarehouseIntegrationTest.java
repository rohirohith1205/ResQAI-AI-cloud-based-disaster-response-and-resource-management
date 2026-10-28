package com.disaster;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class FireStationAndWarehouseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String adminToken;

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("username", username, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        String json = result.getResponse().getContentAsString();
        return "Bearer " + objectMapper.readTree(json).get("token").asText();
    }

    @BeforeEach
    void setUp() throws Exception {
        adminToken = login("admin", "admin123");
    }

    @Test
    void testFireStationsEndpoints() throws Exception {
        mockMvc.perform(get("/api/fire-stations")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())));

        mockMvc.perform(get("/api/fire-stations/stats")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStations", greaterThan(0)))
                .andExpect(jsonPath("$.totalFireEngines", greaterThan(0)))
                .andExpect(jsonPath("$.availableFireEngines", greaterThan(0)));
    }

    @Test
    void testWarehousesAndStockEndpoints() throws Exception {
        mockMvc.perform(get("/api/warehouses")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())));

        mockMvc.perform(get("/api/warehouses/stats")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalWarehouses", greaterThan(0)))
                .andExpect(jsonPath("$.activeWarehouses", greaterThan(0)));

        mockMvc.perform(get("/api/warehouses/1/stock")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[0].warehouseId", is(1)))
                .andExpect(jsonPath("$[0].totalQuantity", greaterThan(0)));
    }

    @Test
    void testResourceInventoryEndpoints() throws Exception {
        mockMvc.perform(get("/api/resources/inventory")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[0].resourceName", notNullValue()));

        mockMvc.perform(get("/api/resources/inventory/stats")
                        .header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalResourceTypes", greaterThan(0)))
                .andExpect(jsonPath("$.totalWarehouses", greaterThan(0)))
                .andExpect(jsonPath("$.resourceSummaries", not(empty())));
    }
}
