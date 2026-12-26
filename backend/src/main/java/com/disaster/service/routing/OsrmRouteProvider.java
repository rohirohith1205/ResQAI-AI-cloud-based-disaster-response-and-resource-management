package com.disaster.service.routing;

import com.disaster.dto.RouteRequest;
import com.disaster.dto.routing.RouteOption;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Free OpenStreetMap road routing provider backed by OSRM
 * (router.project-osrm.org). Requires no API key and returns real road
 * geometry, distances, durations, alternatives, and turn-by-turn steps.
 */
@Service
public class OsrmRouteProvider implements RouteProvider {

    private static final Logger log = LoggerFactory.getLogger(OsrmRouteProvider.class);

    @Value("${app.routing.osrm.url:https://router.project-osrm.org/route/v1}")
    private String baseUrl;

    @Value("${app.routing.osrm.timeout-ms:8000}")
    private int timeoutMs;

    private RestTemplate restTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeoutMs);
        factory.setReadTimeout(timeoutMs);
        return new RestTemplate(factory);
    }

    @Override
    public String getName() {
        return "osrm";
    }

    @Override
    public boolean isConfigured() {
        return baseUrl != null && !baseUrl.isBlank();
    }

    @Override
    public boolean supportsTraffic() {
        return false;
    }

    @Override
    public boolean supportsAlternatives() {
        return true;
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<RouteOption> calculateRoutes(RouteContext context) {
        List<RouteRequest.Point> stops = context.getOrderedStops();
        if (stops == null || stops.size() < 2) {
            throw new RoutingUnavailableException("At least two stops are required");
        }

        String profile = resolveProfile(context.getRequest().getProfile());
        StringBuilder coords = new StringBuilder();
        for (int i = 0; i < stops.size(); i++) {
            RouteRequest.Point p = stops.get(i);
            if (i > 0) coords.append(';');
            coords.append(p.getLongitude()).append(',').append(p.getLatitude());
        }

        String alternatives = (context.getRequest().getAlternativesCount() > 0 && stops.size() == 2) ? "true" : "false";
        String url = String.format("%s/%s/%s?overview=full&geometries=geojson&steps=true&alternatives=%s",
                baseUrl.replaceAll("/+$", ""), profile, coords, alternatives);

        Map<String, Object> body;
        try {
            body = restTemplate().getForObject(url, Map.class);
        } catch (Exception ex) {
            throw new RoutingUnavailableException("OSRM request failed: " + ex.getMessage(), ex);
        }

        if (body == null || !"Ok".equalsIgnoreCase(String.valueOf(body.get("code")))) {
            throw new RoutingUnavailableException("OSRM returned invalid response");
        }

        List<Map<String, Object>> routes = (List<Map<String, Object>>) body.get("routes");
        if (routes == null || routes.isEmpty()) {
            throw new RoutingUnavailableException("OSRM returned no routes");
        }

        List<RouteOption> options = new ArrayList<>();
        for (int idx = 0; idx < routes.size(); idx++) {
            Map<String, Object> route = routes.get(idx);
            RouteOption opt = new RouteOption();
            opt.setIndex(idx);
            opt.setLabel(idx == 0 ? "Fastest Route" : "Alternative " + idx);
            opt.setPreference(idx == 0 ? "fastest" : "alternative");
            opt.setRecommended(idx == 0);

            double distMeters = ((Number) route.getOrDefault("distance", 0)).doubleValue();
            double durSeconds = ((Number) route.getOrDefault("duration", 0)).doubleValue();
            double distKm = Math.round((distMeters / 1000.0) * 100.0) / 100.0;
            double timeMin = Math.round((durSeconds / 60.0) * 100.0) / 100.0;
            opt.setDistanceKm(distKm);
            opt.setTimeMinutes(timeMin);
            opt.setTrafficTimeMinutes(timeMin);
            opt.setDelayMinutes(0.0);
            opt.setTrafficAware(false);
            opt.setAverageSpeedKmph(timeMin > 0 ? Math.round((distKm / (timeMin / 60.0)) * 10.0) / 10.0 : 40.0);

            // Geometry: GeoJSON coordinates are [lng, lat] -> convert to [lat, lng]
            List<double[]> geometry = new ArrayList<>();
            Map<String, Object> geomObj = (Map<String, Object>) route.get("geometry");
            if (geomObj != null && geomObj.get("coordinates") instanceof List<?> rawCoords) {
                for (Object pt : rawCoords) {
                    if (pt instanceof List<?> pair && pair.size() >= 2) {
                        double lng = ((Number) pair.get(0)).doubleValue();
                        double lat = ((Number) pair.get(1)).doubleValue();
                        geometry.add(new double[]{lat, lng});
                    }
                }
            }
            opt.setGeometry(geometry);

            // Turn-by-turn steps
            List<String> steps = new ArrayList<>();
            if (route.get("legs") instanceof List<?> legs) {
                for (Object legObj : legs) {
                    if (legObj instanceof Map<?, ?> leg && leg.get("steps") instanceof List<?> rawSteps) {
                        for (Object stepObj : rawSteps) {
                            if (stepObj instanceof Map<?, ?> step) {
                                String instr = formatInstruction(step);
                                if (instr != null && !instr.isBlank()) {
                                    steps.add(instr);
                                }
                            }
                        }
                    }
                }
            }
            opt.setSteps(steps);
            opt.setTurnCount(steps.size());
            opt.setSummary(String.format("%.2f km · %.1f min via OpenStreetMap roads", distKm, timeMin));
            options.add(opt);
        }

        log.info("[Routing] OSRM returned {} real road route(s) ({} geometry points on primary)",
                options.size(), options.get(0).getGeometry().size());
        return options;
    }

    private String resolveProfile(String requested) {
        if (requested == null) return "driving";
        String p = requested.trim().toLowerCase();
        if (p.contains("foot") || p.contains("walk")) return "foot";
        if (p.contains("cycl") || p.contains("bike")) return "bike";
        return "driving";
    }

    @SuppressWarnings("unchecked")
    private String formatInstruction(Map<?, ?> step) {
        Map<String, Object> maneuver = (Map<String, Object>) step.get("maneuver");
        String type = maneuver != null ? String.valueOf(maneuver.getOrDefault("type", "")) : "";
        String modifier = maneuver != null && maneuver.get("modifier") != null
                ? String.valueOf(maneuver.get("modifier")) : "";
        String road = step.get("name") != null ? String.valueOf(step.get("name")) : "";
        double distM = step.get("distance") instanceof Number n ? n.doubleValue() : 0;

        String action;
        if ("depart".equals(type)) action = "Depart";
        else if ("arrive".equals(type)) action = "Arrive at destination";
        else if ("roundabout".equals(type) || "rotary".equals(type)) action = "Enter roundabout";
        else if (!modifier.isBlank()) action = capitalize(type) + " " + modifier;
        else action = capitalize(type.isBlank() ? "Continue" : type);

        StringBuilder sb = new StringBuilder(action);
        if (!road.isBlank() && !"arrive".equals(type)) {
            sb.append(" onto ").append(road);
        }
        if (distM >= 10 && !"arrive".equals(type)) {
            sb.append(distM >= 1000
                    ? String.format(" (%.1f km)", distM / 1000.0)
                    : String.format(" (%.0f m)", distM));
        }
        return sb.toString();
    }

    private String capitalize(String s) {
        if (s == null || s.isEmpty()) return "";
        String clean = s.replace('_', ' ');
        return Character.toUpperCase(clean.charAt(0)) + clean.substring(1);
    }
}
