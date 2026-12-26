package com.disaster;

import com.disaster.entity.Hospital;
import com.disaster.entity.Disaster;
import com.disaster.entity.RescueMission;
import com.disaster.entity.RescueTeam;
import com.disaster.entity.ResourceCatalog;
import com.disaster.entity.Role;
import com.disaster.entity.User;
import com.disaster.entity.Warehouse;
import com.disaster.enums.MissionStatus;
import com.disaster.repository.DisasterRepository;
import com.disaster.repository.HospitalRepository;
import com.disaster.repository.RescueMissionRepository;
import com.disaster.repository.RescueTeamRepository;
import com.disaster.repository.ResourceCatalogRepository;
import com.disaster.repository.UserRepository;
import com.disaster.repository.WarehouseRepository;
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
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class RescueManagerWorkflowIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
        @Autowired private DisasterRepository disasterRepository;
        @Autowired private RescueMissionRepository missionRepository;
        @Autowired private RescueTeamRepository teamRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private HospitalRepository hospitalRepository;
    @Autowired private ResourceCatalogRepository catalogRepository;
    @Autowired private WarehouseRepository warehouseRepository;

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", username, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private String createRoleUser(Role role) {
        String username = "rm-test-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        User user = new User(username, username + "@example.com", passwordEncoder.encode("Test1234!"), role);
        user.setEmailVerified(true);
        userRepository.save(user);
        return username;
    }

    private long createDisaster(String adminToken) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/disasters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "disasterType", "Flood",
                                "description", "Flooding near the river bank",
                                "severity", "High",
                                "location", "Mumbai",
                                "latitude", 19.0760,
                                "longitude", 72.8777,
                                "priority", "HIGH"))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }

    private long createTeam(String adminToken) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/rescue-teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "teamName", "Manager Workflow Team",
                                "teamLeader", "Test Leader",
                                "location", "Mumbai",
                                "latitude", 19.0760,
                                "longitude", 72.8777,
                                "memberCount", 4,
                                "specialty", "FLOOD_RESCUE",
                                "status", "AVAILABLE"))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }

    private long createMission(String adminToken, long teamId, long disasterId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/missions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Manager workflow rescue",
                                "missionType", "RESCUE",
                                "teamId", teamId,
                                "disasterId", disasterId,
                                "priority", "HIGH"))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }

        private long createNonAdminAssignedMission(String dmoUsername, String dmoToken) throws Exception {
                RescueTeam team = teamRepository.findById(createTeam(dmoToken)).orElseThrow();
                Disaster disaster = disasterRepository.findById(createDisaster(dmoToken)).orElseThrow();
                RescueMission mission = new RescueMission();
                mission.setMissionCode("DMO-" + UUID.randomUUID());
                mission.setTitle("Non-admin test operation");
                mission.setTeam(team);
                mission.setDisaster(disaster);
                mission.setStatus(MissionStatus.PENDING);
                mission.setAssignedBy(dmoUsername);
                mission.setCreatedBy(dmoUsername);
                mission.setPriority("MEDIUM");
                mission.setCreatedAt(LocalDateTime.now());
                return missionRepository.save(mission).getId();
        }

        @Test
        void demoCredentialsResolveToAdminAndRescueManagerRoles() throws Exception {
                mockMvc.perform(post("/api/auth/login")
                                                .contentType(MediaType.APPLICATION_JSON)
                                                .content(objectMapper.writeValueAsString(Map.of("username", "admin", "password", "admin123"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.role").value("ADMIN"));

                mockMvc.perform(post("/api/auth/login")
                                                .contentType(MediaType.APPLICATION_JSON)
                                                .content(objectMapper.writeValueAsString(Map.of("username", "rescue", "password", "rescue123"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.role").value("RESCUE_MANAGER"))
                                .andExpect(jsonPath("$.permissions", hasItem("RESCUE_OPERATION_VIEW")));
        }

                    @Test
                    void adminRoutePlanPersistsDestinationWithoutResolvingIncident() throws Exception {
                        String adminToken = login("admin", "admin123");
                        long missionId = createMission(adminToken, createTeam(adminToken), createDisaster(adminToken));
                        Hospital hospital = new Hospital();
                        hospital.setName("Confirmed Route Hospital");
                        hospital.setAddress("Mumbai");
                        hospital.setLatitude(19.08);
                        hospital.setLongitude(72.88);
                        hospital = hospitalRepository.save(hospital);

                        mockMvc.perform(put("/api/missions/{id}", missionId)
                                        .header("Authorization", "Bearer " + adminToken)
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .content(objectMapper.writeValueAsString(Map.of(
                                                "dispatchPlan", objectMapper.writeValueAsString(Map.of(
                                                        "destination", Map.of("type", "HOSPITAL", "id", hospital.getId(), "name", hospital.getName()),
                                                        "routeGeometry", new double[][]{{19.076, 72.8777}, {19.08, 72.88}}))))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.destinationType").value("HOSPITAL"))
                                .andExpect(jsonPath("$.destinationName").value("Confirmed Route Hospital"));

                        long disasterId = objectMapper.readTree(mockMvc.perform(get("/api/missions/{id}", missionId)
                                        .header("Authorization", "Bearer " + adminToken))
                                .andReturn().getResponse().getContentAsString()).get("disasterId").asLong();
                        mockMvc.perform(get("/api/disasters/{id}", disasterId)
                                        .header("Authorization", "Bearer " + adminToken))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
                    }

    @Test
    void managerWorkflowRequiresDestinationConfirmationAndBlocksReassignment() throws Exception {
        String adminToken = login("admin", "admin123");
        String managerToken = login(createRoleUser(Role.RESCUE_MANAGER), "Test1234!");
        String hospitalManagerToken = login(createRoleUser(Role.HOSPITAL_STAFF), "Test1234!");
        long teamId = createTeam(adminToken);
        long disasterId = createDisaster(adminToken);
        long missionId = createMission(adminToken, teamId, disasterId);
        mockMvc.perform(get("/api/disasters/{id}", disasterId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        String dmoUsername = createRoleUser(Role.DMO);
        String dmoToken = login(dmoUsername, "Test1234!");
        long otherMissionId = createNonAdminAssignedMission(dmoUsername, dmoToken);
        mockMvc.perform(put("/api/missions/{id}", missionId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("dispatchPlan", "{\"routeType\":\"ADMIN_UPDATE\"}"))))
                .andExpect(status().isOk());
        Hospital hospital = new Hospital();
        hospital.setName("Workflow Hospital");
        hospital.setLatitude(19.08);
        hospital.setLongitude(72.88);
        hospital.setAddress("Mumbai");
        hospital = hospitalRepository.save(hospital);

        mockMvc.perform(get("/api/missions/manager/operations")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + missionId + ")]").exists());

        mockMvc.perform(get("/api/missions/{id}/events", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].message", containsString("updated by admin")));

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title == 'Admin updated operation route')]").exists());

        mockMvc.perform(get("/api/missions/manager/operations")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + otherMissionId + ")]").doesNotExist());

        mockMvc.perform(post("/api/missions/{id}/acknowledge", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acknowledgedAt").isNotEmpty());

        mockMvc.perform(get("/api/disasters/{id}", disasterId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ASSIGNED"));

        mockMvc.perform(post("/api/missions/{id}/start-rescue", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mockMvc.perform(put("/api/missions/{id}/destination", missionId)
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "HOSPITAL",
                                "id", hospital.getId(),
                                "dispatchPlan", "{\"routeGeometry\":[[19.076,72.8777],[19.08,72.88]]}"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.destinationName").value("Workflow Hospital"));

        mockMvc.perform(post("/api/missions/{id}/en-route", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EN_ROUTE_TO_DESTINATION"));

        LocalDateTime arrivedAt = LocalDateTime.now().minusMinutes(2).truncatedTo(ChronoUnit.SECONDS);
        mockMvc.perform(post("/api/missions/{id}/arrival", missionId)
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("arrivedAt", arrivedAt))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARRIVAL_REPORTED"));

        mockMvc.perform(post("/api/missions/{id}/complete-operation", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/missions/{id}/arrival-confirmation/hospital/{facilityId}", missionId, hospital.getId())
                        .header("Authorization", "Bearer " + hospitalManagerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARRIVAL_CONFIRMED"));

        mockMvc.perform(post("/api/missions/{id}/complete-operation", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(get("/api/disasters/{id}", disasterId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));

        mockMvc.perform(put("/api/rescue-teams/{id}/assign/{disasterId}", teamId, disasterId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/missions")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "forbidden"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/missions/{id}", missionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn();

        mockMvc.perform(get("/api/missions/{id}", otherMissionId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/missions")
                        .header("Authorization", "Bearer " + dmoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "not permitted"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/rescue-teams/{id}/assign/{disasterId}", teamId, disasterId)
                        .header("Authorization", "Bearer " + dmoToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void resourceRequestsCanBeTrackedAndProcessedWithoutInventoryMutation() throws Exception {
        String adminToken = login("admin", "admin123");
        String managerToken = login(createRoleUser(Role.RESCUE_MANAGER), "Test1234!");
        long teamId = createTeam(adminToken);
        long disasterId = createDisaster(adminToken);
        long missionId = createMission(adminToken, teamId, disasterId);

        ResourceCatalog resource = catalogRepository.findAll().get(0);
        Warehouse warehouse = warehouseRepository.findAll().stream()
                .filter(item -> "ACTIVE".equalsIgnoreCase(item.getStatus())).findFirst().orElseThrow();

        MvcResult requestResult = mockMvc.perform(post("/api/resource-requests")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "missionId", missionId,
                                "resourceId", resource.getId(),
                                "quantity", 12,
                                "priority", "HIGH",
                                "deliveryLocation", "Mumbai incident staging point",
                                "description", "Additional drinking water for evacuees"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        JsonNode request = objectMapper.readTree(requestResult.getResponse().getContentAsString());
        long requestId = request.get("id").asLong();

        mockMvc.perform(get("/api/resource-requests")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + requestId + ")]").exists());

        mockMvc.perform(put("/api/resource-requests/{id}/status", requestId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APPROVED", "warehouseId", warehouse.getId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(put("/api/resource-requests/{id}/status", requestId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "DISPATCHED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DISPATCHED"));

        mockMvc.perform(put("/api/resource-requests/{id}/status", requestId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "DELIVERED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));

        mockMvc.perform(get("/api/resource-requests/{id}", requestId)
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));
    }

    @Test
    void adminCanListUsersAndPromoteAnAccountToRescueManager() throws Exception {
        String adminToken = login("admin", "admin123");
        User admin = userRepository.findByUsername("admin").orElseThrow();
        mockMvc.perform(put("/api/users/{id}/role", admin.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "RESCUE_MANAGER"))))
                .andExpect(status().isForbidden());

        String username = createRoleUser(Role.USER);
        User account = userRepository.findByUsername(username).orElseThrow();

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + account.getId() + ")].active").value(true));

        mockMvc.perform(put("/api/users/{id}/role", account.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "RESCUE_MANAGER"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/users").param("role", "RESCUE_MANAGER")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + account.getId() + ")].role").value("RESCUE_MANAGER"));

        login(username, "Test1234!");
    }
}
