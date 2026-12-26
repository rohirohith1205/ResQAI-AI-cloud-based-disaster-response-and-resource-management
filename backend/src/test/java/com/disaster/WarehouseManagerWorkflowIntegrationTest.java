package com.disaster;

import com.disaster.entity.*;
import com.disaster.enums.MissionStatus;
import com.disaster.enums.ResourceRequestStatus;
import com.disaster.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class WarehouseManagerWorkflowIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DisasterRepository disasterRepository;
    @Autowired private RescueMissionRepository missionRepository;
    @Autowired private RescueTeamRepository teamRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ResourceCatalogRepository catalogRepository;
    @Autowired private WarehouseRepository warehouseRepository;
    @Autowired private WarehouseStockRepository warehouseStockRepository;
    @Autowired private ResourceRequestRepository requestRepository;
    @Autowired private InventoryTransactionRepository transactionRepository;

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", username, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private String createRoleUser(Role role) {
        String username = "wh-test-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        User user = new User(username, username + "@example.com", passwordEncoder.encode("Test1234!"), role);
        user.setEmailVerified(true);
        userRepository.save(user);
        return username;
    }

    @Test
    void testFullWarehouseManagerWorkflow() throws Exception {
        // 1. Create users
        String adminUser = createRoleUser(Role.ADMIN);
        String rmUser = createRoleUser(Role.RESCUE_MANAGER);
        String wmUser = createRoleUser(Role.WAREHOUSE_MANAGER);

        String adminToken = login(adminUser, "Test1234!");
        String rmToken = login(rmUser, "Test1234!");
        String wmToken = login(wmUser, "Test1234!");

        // 2. Warehouse Manager creates a warehouse
        Map<String, Object> whPayload = new HashMap<>();
        whPayload.put("name", "Regional Test Logistics Hub");
        whPayload.put("address", "Plot 42 Industrial Area");
        whPayload.put("city", "Nagpur");
        whPayload.put("state", "Maharashtra");
        whPayload.put("latitude", 21.1458);
        whPayload.put("longitude", 79.0882);
        whPayload.put("contactPerson", "Rajesh Sharma");
        whPayload.put("contactPhone", "+91 98765 11111");
        whPayload.put("contactEmail", "rajesh@hub.org");
        whPayload.put("capacity", 15000);
        whPayload.put("status", "ACTIVE");

        MvcResult createWhResult = mockMvc.perform(post("/api/warehouses")
                        .header("Authorization", "Bearer " + wmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(whPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name", is("Regional Test Logistics Hub")))
                .andReturn();

        long whId = objectMapper.readTree(createWhResult.getResponse().getContentAsString()).get("id").asLong();

        // 3. Find Drinking Water catalog item
        ResourceCatalog water = catalogRepository.findAll().stream()
                .filter(r -> r.getName().equalsIgnoreCase("Drinking Water"))
                .findFirst()
                .orElseGet(() -> catalogRepository.save(new ResourceCatalog(null, "Drinking Water", "WATER", "litres", "Clean drinking water")));

        // 4. Warehouse Manager adds incoming stock (500 units)
        mockMvc.perform(post("/api/resources/stock/add")
                        .header("Authorization", "Bearer " + wmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "warehouseId", whId,
                                "resourceId", water.getId(),
                                "quantity", 500,
                                "notes", "Incoming tanker shipment T-101"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalQuantity", is(500)))
                .andExpect(jsonPath("$.availableQuantity", is(500)));

        // Verify transaction logged
        assertTrue(transactionRepository.findAll().stream()
                .anyMatch(t -> t.getWarehouse().getId().equals(whId) && "STOCK_IN".equals(t.getTransactionType()) && t.getQuantity() == 500));

        // 5. Setup an Admin-assigned mission for Rescue Manager
        Disaster d = new Disaster();
        d.setDisasterType("Cyclone");
        d.setDescription("Coastal cyclone response");
        d.setSeverity("HIGH");
        d.setLocation("Nagpur");
        d.setLatitude(21.1458);
        d.setLongitude(79.0882);
        d.setDate(LocalDateTime.now());
        d.setStatus(com.disaster.entity.DisasterStatus.ASSIGNED);
        d.setUser(userRepository.findByUsername(adminUser).orElseThrow());
        Disaster savedD = disasterRepository.save(d);

        RescueTeam team = new RescueTeam();
        team.setTeamName("Alpha Response Team");
        team.setSpecialty("Flood & Cyclone");
        team.setStatus("AVAILABLE");
        team.setLocation("Nagpur");
        team.setLatitude(21.1458);
        team.setLongitude(79.0882);
        team.setMemberCount(8);
        RescueTeam savedTeam = teamRepository.save(team);

        RescueMission mission = new RescueMission();
        mission.setMissionCode("OP-WH-TEST");
        mission.setDisaster(savedD);
        mission.setTeam(savedTeam);
        mission.setStatus(MissionStatus.ASSIGNED);
        mission.setPriority("HIGH");
        mission.setAssignedBy(adminUser);
        mission.setStartTime(LocalDateTime.now());
        RescueMission savedMission = missionRepository.save(mission);

        // 6. Rescue Manager creates resource request for 200 units of water
        MvcResult reqResult = mockMvc.perform(post("/api/resource-requests")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "missionId", savedMission.getId(),
                                "resourceId", water.getId(),
                                "quantity", 200,
                                "priority", "HIGH",
                                "deliveryLocation", "Camp Nagpur West",
                                "description", "Emergency drinking water needed"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.quantity", is(200)))
                .andReturn();

        long reqId = objectMapper.readTree(reqResult.getResponse().getContentAsString()).get("id").asLong();

        // 7. Warehouse Manager approves and reserves 200 units from the warehouse
        mockMvc.perform(put("/api/resource-requests/" + reqId + "/status")
                        .header("Authorization", "Bearer " + wmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "APPROVED",
                                "warehouseId", String.valueOf(whId),
                                "approvedQuantity", "200",
                                "note", "Allocated from Nagpur Hub"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("APPROVED")))
                .andExpect(jsonPath("$.approvedQuantity", is(200)));

        // Verify inventory reservation
        WarehouseStock stockAfterApproval = warehouseStockRepository.findByWarehouseIdAndResourceId(whId, water.getId()).orElseThrow();
        assertEquals(500, stockAfterApproval.getTotalQuantity());
        assertEquals(200, stockAfterApproval.getReservedQuantity());
        assertEquals(300, stockAfterApproval.getAvailableQuantity());

        // 8. Over-allocation prevention: Attempting to approve 400 more (only 300 available)
        MvcResult req2Result = mockMvc.perform(post("/api/resource-requests")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "missionId", savedMission.getId(),
                                "resourceId", water.getId(),
                                "quantity", 400,
                                "priority", "HIGH",
                                "deliveryLocation", "Camp Nagpur East"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long req2Id = objectMapper.readTree(req2Result.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/resource-requests/" + req2Id + "/status")
                        .header("Authorization", "Bearer " + wmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "APPROVED",
                                "warehouseId", String.valueOf(whId),
                                "approvedQuantity", "400"
                        ))))
                .andExpect(status().isBadRequest()); // Insufficient stock!

        // 9. Warehouse Manager dispatches the approved request
        mockMvc.perform(put("/api/resource-requests/" + reqId + "/status")
                        .header("Authorization", "Bearer " + wmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "DISPATCHED",
                                "warehouseId", String.valueOf(whId),
                                "trackingNumber", "TRK-998877",
                                "dispatchNotes", "Dispatched with Driver Ramesh"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("DISPATCHED")))
                .andExpect(jsonPath("$.dispatchedAt").isNotEmpty());

        // Stock after dispatch: Physical stock reduced from 500 to 300, reserved reduced from 200 to 0, dispatched = 200
        WarehouseStock stockAfterDispatch = warehouseStockRepository.findByWarehouseIdAndResourceId(whId, water.getId()).orElseThrow();
        assertEquals(300, stockAfterDispatch.getTotalQuantity());
        assertEquals(0, stockAfterDispatch.getReservedQuantity());
        assertEquals(300, stockAfterDispatch.getAvailableQuantity());
        assertEquals(200, stockAfterDispatch.getAssignedQuantity());

        // Verify dispatch transaction recorded
        assertTrue(transactionRepository.findAll().stream()
                .anyMatch(t -> t.getWarehouse().getId().equals(whId) && "DISPATCH".equals(t.getTransactionType()) && t.getQuantity() == 200));

        // 10. Role Restriction check: Warehouse Manager cannot confirm delivery on behalf of Rescue Manager
        mockMvc.perform(put("/api/resource-requests/" + reqId + "/status")
                        .header("Authorization", "Bearer " + wmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "DELIVERED"))))
                .andExpect(status().isForbidden());

        // 11. Rescue Manager confirms delivery
        mockMvc.perform(put("/api/resource-requests/" + reqId + "/confirm-delivery")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("DELIVERED")))
                .andExpect(jsonPath("$.deliveredAt").isNotEmpty());

        // 12. Admin can view warehouse info and transactions
        mockMvc.perform(get("/api/warehouses/" + whId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Regional Test Logistics Hub")));

        mockMvc.perform(get("/api/resources/transactions")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("warehouseId", String.valueOf(whId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(2))));
    }
}
