package com.disaster.controller;

import com.disaster.dto.MissionEventDTO;
import com.disaster.dto.ArrivalReportRequest;
import com.disaster.dto.MissionDestinationRequest;
import com.disaster.dto.RescueMissionDTO;
import com.disaster.entity.Role;
import com.disaster.enums.MissionStatus;
import com.disaster.security.UserDetailsImpl;
import com.disaster.service.MissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/missions")
public class MissionController {

    private final MissionService missionService;

    public MissionController(MissionService missionService) {
        this.missionService = missionService;
    }

    @GetMapping
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getAll(@AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(isRescueManager(user) ? missionService.getRescueManagerOperations() : missionService.getAll());
    }

    @GetMapping("/manager/operations")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getRescueManagerOperations() {
        return ResponseEntity.ok(missionService.getRescueManagerOperations());
    }

    @GetMapping("/arrival-confirmations/hospitals")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'HOSPITAL_MANAGE')")
    public ResponseEntity<List<RescueMissionDTO>> getHospitalArrivalConfirmations() {
        return ResponseEntity.ok(missionService.getAwaitingArrivalConfirmation("HOSPITAL"));
    }

    @GetMapping("/arrival-confirmations/shelters")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'SHELTER_MANAGE')")
    public ResponseEntity<List<RescueMissionDTO>> getShelterArrivalConfirmations() {
        return ResponseEntity.ok(missionService.getAwaitingArrivalConfirmation("SHELTER"));
    }

    @GetMapping("/incoming/hospitals")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'HOSPITAL_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getIncomingHospitalMissions() {
        return ResponseEntity.ok(missionService.getIncomingByDestinationType("HOSPITAL"));
    }

    @GetMapping("/incoming/shelters")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'SHELTER_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getIncomingShelterMissions() {
        return ResponseEntity.ok(missionService.getIncomingByDestinationType("SHELTER"));
    }

    @PostMapping("/{id}/acknowledge")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_UPDATE')")
    public ResponseEntity<RescueMissionDTO> acknowledge(@PathVariable Long id,
                                                        @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.acknowledge(id, user.getUsername()));
    }

    @PostMapping("/{id}/start-rescue")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_UPDATE')")
    public ResponseEntity<RescueMissionDTO> startRescue(@PathVariable Long id,
                                                        @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.startRescue(id, user.getUsername()));
    }

    @PutMapping("/{id}/destination")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_UPDATE')")
    public ResponseEntity<RescueMissionDTO> selectDestination(@PathVariable Long id,
                                                              @RequestBody MissionDestinationRequest request,
                                                              @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.selectDestination(id, request.getType(), request.getId(),
                request.getDispatchPlan(), user.getUsername()));
    }

    @PostMapping("/{id}/en-route")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_UPDATE')")
    public ResponseEntity<RescueMissionDTO> markEnRoute(@PathVariable Long id,
                                                        @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.markEnRoute(id, user.getUsername()));
    }

    @PostMapping("/{id}/arrival")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_UPDATE')")
    public ResponseEntity<RescueMissionDTO> reportArrival(@PathVariable Long id,
                                                          @Valid @RequestBody ArrivalReportRequest request,
                                                          @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.reportArrival(id, request.getArrivedAt(), user.getUsername()));
    }

    @PostMapping("/{id}/arrival-confirmation/hospital/{facilityId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'HOSPITAL_MANAGE')")
    public ResponseEntity<RescueMissionDTO> confirmHospitalArrival(@PathVariable Long id,
                                                                   @PathVariable Long facilityId,
                                                                   @RequestBody(required = false) Map<String, Integer> body,
                                                                   @AuthenticationPrincipal UserDetailsImpl user) {
        Integer count = body != null ? body.get("count") : null;
        return ResponseEntity.ok(missionService.confirmArrival(id, "HOSPITAL", facilityId, user.getUsername(), count));
    }

    @PostMapping("/{id}/arrival-confirmation/shelter/{facilityId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'SHELTER_MANAGE')")
    public ResponseEntity<RescueMissionDTO> confirmShelterArrival(@PathVariable Long id,
                                                                  @PathVariable Long facilityId,
                                                                  @RequestBody(required = false) Map<String, Integer> body,
                                                                  @AuthenticationPrincipal UserDetailsImpl user) {
        Integer count = body != null ? body.get("count") : null;
        return ResponseEntity.ok(missionService.confirmArrival(id, "SHELTER", facilityId, user.getUsername(), count));
    }

    @PostMapping("/{id}/complete-operation")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_OPERATION_UPDATE')")
    public ResponseEntity<RescueMissionDTO> completeOperation(@PathVariable Long id,
                                                               @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.completeOperation(id, user.getUsername()));
    }

    @GetMapping("/transitions/{status}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<MissionStatus>> getAllowedTransitions(@PathVariable MissionStatus status) {
        return ResponseEntity.ok(missionService.getAllowedTransitions(status));
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getByStatus(@PathVariable MissionStatus status,
                                                              @AuthenticationPrincipal UserDetailsImpl user) {
        List<RescueMissionDTO> missions = isRescueManager(user)
                ? missionService.getRescueManagerOperations().stream().filter(m -> m.getStatus() == status).toList()
                : missionService.getByStatus(status);
        return ResponseEntity.ok(missions);
    }

    @GetMapping("/team/{teamId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getByTeam(@PathVariable Long teamId,
                                                            @AuthenticationPrincipal UserDetailsImpl user) {
        List<RescueMissionDTO> missions = isRescueManager(user)
                ? missionService.getRescueManagerOperations().stream().filter(m -> teamId.equals(m.getTeamId())).toList()
                : missionService.getByTeam(teamId);
        return ResponseEntity.ok(missions);
    }

    @GetMapping("/team/{teamId}/status/{status}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getByTeamAndStatus(@PathVariable Long teamId,
                                                                     @PathVariable MissionStatus status,
                                                                     @AuthenticationPrincipal UserDetailsImpl user) {
        List<RescueMissionDTO> missions = isRescueManager(user)
                ? missionService.getRescueManagerOperations().stream()
                    .filter(m -> teamId.equals(m.getTeamId()) && m.getStatus() == status).toList()
                : missionService.getByTeamAndStatus(teamId, status);
        return ResponseEntity.ok(missions);
    }

    @GetMapping("/disaster/{disasterId}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<RescueMissionDTO>> getByDisaster(@PathVariable Long disasterId,
                                                                @AuthenticationPrincipal UserDetailsImpl user) {
        List<RescueMissionDTO> missions = isRescueManager(user)
                ? missionService.getRescueManagerOperations().stream().filter(m -> disasterId.equals(m.getDisasterId())).toList()
                : missionService.getByDisaster(disasterId);
        return ResponseEntity.ok(missions);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<RescueMissionDTO> getById(@PathVariable Long id,
                                                    @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(isRescueManager(user)
                ? missionService.getRescueManagerOperation(id) : missionService.getById(id));
    }

    @GetMapping("/{id}/events")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_VIEW')")
    public ResponseEntity<List<MissionEventDTO>> getEvents(@PathVariable Long id,
                                                           @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(isRescueManager(user)
                ? missionService.getRescueManagerEvents(id) : missionService.getEvents(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RescueMissionDTO> create(@Valid @RequestBody RescueMissionDTO dto,
                                                   @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(missionService.create(dto, user != null ? user.getUsername() : "system"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_MANAGE')")
    public ResponseEntity<RescueMissionDTO> update(@PathVariable Long id, @Valid @RequestBody RescueMissionDTO dto,
                                                   @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(missionService.update(id, dto, user != null ? user.getUsername() : "system"));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_MANAGE')")
    public ResponseEntity<RescueMissionDTO> updateStatus(@PathVariable Long id,
                                                         @RequestBody Map<String, String> body,
                                                         @AuthenticationPrincipal UserDetailsImpl user) {
        MissionStatus status = MissionStatus.valueOf(body.get("status"));
        return ResponseEntity.ok(missionService.updateStatus(id, status, body.get("reason"),
                user != null ? user.getUsername() : "system"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("@rbacService.hasPermission(authentication.principal, 'RESCUE_TEAM_MANAGE')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        missionService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private boolean isRescueManager(UserDetailsImpl user) {
        return user != null && user.getRole() == Role.RESCUE_MANAGER;
    }
}
