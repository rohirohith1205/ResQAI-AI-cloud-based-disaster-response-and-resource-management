package com.disaster.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

@Component
@Order(3)
public class SeedDataLoader implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedDataLoader.class);

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public SeedDataLoader(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) {
        log.info("Checking database tables for seed data: resource_catalog, warehouses, warehouse_stock, fire_stations, disasters, vehicles, equipment, members");
        try {
            seedResourceCatalog();
            seedWarehouses();
            seedWarehouseStock();
            seedFireStations();
            seedRescueVehicles();
            seedRescueEquipment();
            seedTeamMembers();
            resetPostgresSequences();
        } catch (Exception e) {
            log.error("Error executing SeedDataLoader: {}", e.getMessage(), e);
        }
    }

    private InputStream getStream(String filename) {
        try {
            InputStream is = SeedDataLoader.class.getClassLoader().getResourceAsStream("seed-data/" + filename);
            if (is != null) return is;

            is = Thread.currentThread().getContextClassLoader().getResourceAsStream("seed-data/" + filename);
            if (is != null) return is;

            ClassPathResource cpr = new ClassPathResource("seed-data/" + filename);
            if (cpr.exists()) return cpr.getInputStream();

            String[] candidatePaths = {
                "src/main/resources/seed-data/" + filename,
                "target/classes/seed-data/" + filename,
                "../Json data/seed-data/" + filename,
                "Json data/seed-data/" + filename,
                "../../Json data/seed-data/" + filename,
                "v:/File/Documents/projects/Major Project/updated project/Json data/seed-data/" + filename,
                "v:/File/Documents/projects/Major Project/updated project/backend/src/main/resources/seed-data/" + filename
            };

            for (String path : candidatePaths) {
                File f = new File(path);
                if (f.exists() && f.canRead()) {
                    log.info("Found seed file {} at filesystem path {}", filename, f.getAbsolutePath());
                    return new FileInputStream(f);
                }
            }
        } catch (Exception e) {
            log.warn("Could not open seed stream for {}: {}", filename, e.getMessage());
        }
        return null;
    }

    private void seedResourceCatalog() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM resource_catalog", Integer.class);
        if (count != null && count > 0) {
            log.info("resource_catalog already contains {} records.", count);
            return;
        }

        InputStream is = getStream("resources.json");
        if (is == null) {
            log.warn("Could not find resources.json for seeding.");
            return;
        }

        try (is) {
            List<Map<String, Object>> list = objectMapper.readValue(is, new TypeReference<>() {});
            String sql = "INSERT INTO resource_catalog (id, name, category, unit, description) VALUES (?, ?, ?, ?, ?)";
            jdbcTemplate.batchUpdate(sql, list, list.size(), (PreparedStatement ps, Map<String, Object> map) -> {
                ps.setLong(1, Long.parseLong(map.get("id").toString()));
                ps.setString(2, (String) map.get("name"));
                ps.setString(3, (String) map.get("category"));
                ps.setString(4, (String) map.get("unit"));
                ps.setString(5, (String) map.get("description"));
            });
            log.info("Successfully batch seeded {} resource catalog records.", list.size());
        } catch (Exception e) {
            log.error("Failed to seed resource_catalog: {}", e.getMessage(), e);
        }
    }

    private void seedWarehouses() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM warehouses", Integer.class);
        if (count != null && count > 0) {
            log.info("warehouses already contains {} records.", count);
            return;
        }

        InputStream is = getStream("warehouses.json");
        if (is == null) {
            log.warn("Could not find warehouses.json for seeding.");
            return;
        }

        try (is) {
            List<Map<String, Object>> list = objectMapper.readValue(is, new TypeReference<>() {});
            String sql = "INSERT INTO warehouses (id, name, city_id, city, state, latitude, longitude, address, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
            jdbcTemplate.batchUpdate(sql, list, list.size(), (PreparedStatement ps, Map<String, Object> map) -> {
                ps.setLong(1, Long.parseLong(map.get("id").toString()));
                ps.setString(2, (String) map.get("name"));
                ps.setObject(3, map.get("cityId") != null ? Long.parseLong(map.get("cityId").toString()) : null);
                ps.setString(4, (String) map.get("city"));
                ps.setString(5, (String) map.get("state"));
                ps.setDouble(6, map.get("latitude") != null ? Double.parseDouble(map.get("latitude").toString()) : 0.0);
                ps.setDouble(7, map.get("longitude") != null ? Double.parseDouble(map.get("longitude").toString()) : 0.0);
                ps.setString(8, (String) map.get("address"));
                ps.setString(9, map.get("status") != null ? (String) map.get("status") : "ACTIVE");
            });
            log.info("Successfully batch seeded {} warehouses.", list.size());
        } catch (Exception e) {
            log.error("Failed to seed warehouses: {}", e.getMessage(), e);
        }
    }

    private void seedWarehouseStock() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM warehouse_stock", Integer.class);
        if (count != null && count > 0) {
            log.info("warehouse_stock already contains {} records.", count);
            return;
        }

        InputStream is = getStream("warehouse_stock.json");
        if (is == null) {
            log.warn("Could not find warehouse_stock.json for seeding.");
            return;
        }

        try (is) {
            List<Map<String, Object>> list = objectMapper.readValue(is, new TypeReference<>() {});
            String sql = "INSERT INTO warehouse_stock (id, warehouse_id, resource_id, total_quantity, reserved_quantity, assigned_quantity, available_quantity, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
            jdbcTemplate.batchUpdate(sql, list, list.size(), (PreparedStatement ps, Map<String, Object> map) -> {
                long id = Long.parseLong(map.get("id").toString());
                long whId = Long.parseLong(map.get("warehouseId").toString());
                long resId = Long.parseLong(map.get("resourceId").toString());
                long total = map.get("totalQuantity") != null ? Long.parseLong(map.get("totalQuantity").toString()) : 0L;
                long reserved = map.get("reservedQuantity") != null ? Long.parseLong(map.get("reservedQuantity").toString()) : 0L;
                long assigned = map.get("assignedQuantity") != null ? Long.parseLong(map.get("assignedQuantity").toString()) : 0L;
                long available = total - reserved - assigned;

                Timestamp ts = Timestamp.valueOf(LocalDateTime.now());
                if (map.get("lastUpdated") != null) {
                    try {
                        ts = Timestamp.valueOf(Instant.parse(map.get("lastUpdated").toString()).atZone(ZoneOffset.UTC).toLocalDateTime());
                    } catch (Exception ignored) {}
                }

                ps.setLong(1, id);
                ps.setLong(2, whId);
                ps.setLong(3, resId);
                ps.setLong(4, total);
                ps.setLong(5, reserved);
                ps.setLong(6, assigned);
                ps.setLong(7, available);
                ps.setTimestamp(8, ts);
            });
            log.info("Successfully batch seeded {} warehouse stock items.", list.size());
        } catch (Exception e) {
            log.error("Failed to seed warehouse_stock: {}", e.getMessage(), e);
        }
    }

    private void seedFireStations() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM fire_stations", Integer.class);
        if (count != null && count > 0) {
            log.info("fire_stations already contains {} records.", count);
            return;
        }

        InputStream is = getStream("fire_stations.json");
        if (is == null) {
            log.warn("Could not find fire_stations.json for seeding.");
            return;
        }

        try (is) {
            List<Map<String, Object>> list = objectMapper.readValue(is, new TypeReference<>() {});
            String sql = "INSERT INTO fire_stations (id, name, city_id, city, state, latitude, longitude, address, fire_engines, available_fire_engines, personnel_count, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            jdbcTemplate.batchUpdate(sql, list, list.size(), (PreparedStatement ps, Map<String, Object> map) -> {
                ps.setLong(1, Long.parseLong(map.get("id").toString()));
                ps.setString(2, (String) map.get("name"));
                ps.setObject(3, map.get("cityId") != null ? Long.parseLong(map.get("cityId").toString()) : null);
                ps.setString(4, (String) map.get("city"));
                ps.setString(5, (String) map.get("state"));
                ps.setDouble(6, map.get("latitude") != null ? Double.parseDouble(map.get("latitude").toString()) : 0.0);
                ps.setDouble(7, map.get("longitude") != null ? Double.parseDouble(map.get("longitude").toString()) : 0.0);
                ps.setString(8, (String) map.get("address"));
                ps.setInt(9, map.get("fireEngines") != null ? Integer.parseInt(map.get("fireEngines").toString()) : 0);
                ps.setInt(10, map.get("availableFireEngines") != null ? Integer.parseInt(map.get("availableFireEngines").toString()) : 0);
                ps.setInt(11, map.get("personnelCount") != null ? Integer.parseInt(map.get("personnelCount").toString()) : 0);
                ps.setString(12, map.get("status") != null ? (String) map.get("status") : "OPERATIONAL");
            });
            log.info("Successfully batch seeded {} fire stations.", list.size());
        } catch (Exception e) {
            log.error("Failed to seed fire_stations: {}", e.getMessage(), e);
        }
    }

    private void seedRescueVehicles() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM rescue_vehicles", Integer.class);
        if (count != null && count > 0) {
            log.info("rescue_vehicles already contains {} records.", count);
            return;
        }

        List<Map<String, Object>> teams = jdbcTemplate.queryForList("SELECT id, latitude, longitude FROM rescue_teams");
        if (teams.isEmpty()) return;

        String sql = "INSERT INTO rescue_vehicles (team_id, vehicle_type, registration_number, model, capacity, status, latitude, longitude, fuel_level, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)";

        List<Object[]> rows = new java.util.ArrayList<>();
        for (int i = 0; i < teams.size(); i++) {
            Map<String, Object> t = teams.get(i);
            long teamId = Long.parseLong(t.get("id").toString());
            double lat = t.get("latitude") != null ? Double.parseDouble(t.get("latitude").toString()) : 20.5937;
            double lng = t.get("longitude") != null ? Double.parseDouble(t.get("longitude").toString()) : 78.9629;

            rows.add(new Object[]{teamId, "AMBULANCE", "AMB-" + String.format("%04d", teamId), "Force Traveller BLS Ambulance", 4, "AVAILABLE", lat, lng, 95});

            String type = (i % 4 == 0) ? "TRUCK" : (i % 4 == 1) ? "BOAT" : (i % 4 == 2) ? "FIRE_TRUCK" : "SUV";
            String model = (i % 4 == 0) ? "Tata 407 Heavy Rescue Truck" : (i % 4 == 1) ? "Inflatable Inmar 470 Rescue Boat" : (i % 4 == 2) ? "Ashok Leyland 4000L Tender" : "Mahindra Scorpio 4x4 Command Unit";
            int cap = (i % 4 == 0) ? 8 : (i % 4 == 1) ? 6 : (i % 4 == 2) ? 6 : 5;
            rows.add(new Object[]{teamId, type, type.substring(0, 3) + "-" + String.format("%04d", teamId), model, cap, "AVAILABLE", lat, lng, 90});
        }

        jdbcTemplate.batchUpdate(sql, rows);
        log.info("Successfully batch seeded {} rescue vehicles across {} teams.", rows.size(), teams.size());
    }

    private void seedRescueEquipment() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM rescue_equipment", Integer.class);
        if (count != null && count > 0) {
            log.info("rescue_equipment already contains {} records.", count);
            return;
        }

        List<Long> teamIds = jdbcTemplate.query("SELECT id FROM rescue_teams", (rs, rowNum) -> rs.getLong("id"));
        if (teamIds.isEmpty()) return;

        String sql = "INSERT INTO rescue_equipment (team_id, name, equipment_type, total_quantity, available_quantity, deployed_quantity, in_maintenance_quantity, status, condition, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)";

        List<Object[]> rows = new java.util.ArrayList<>();
        for (Long teamId : teamIds) {
            rows.add(new Object[]{teamId, "First-Aid & Trauma Kits", "MEDICAL", 30, 25, 5, 0, "AVAILABLE", "GOOD"});
            rows.add(new Object[]{teamId, "Inflatable Rescue Boats & Life Jackets", "RESCUE", 10, 8, 2, 0, "AVAILABLE", "GOOD"});
            rows.add(new Object[]{teamId, "Thermal Imaging & Search Cameras", "SEARCH", 6, 5, 1, 0, "AVAILABLE", "GOOD"});
            rows.add(new Object[]{teamId, "VHF Emergency Communication Radios", "COMMUNICATION", 25, 25, 0, 0, "AVAILABLE", "GOOD"});
            rows.add(new Object[]{teamId, "PPE, Helmets & Protective Boots", "PROTECTION", 60, 55, 5, 0, "AVAILABLE", "GOOD"});
            rows.add(new Object[]{teamId, "Portable Generators & Floodlights", "POWER", 8, 6, 2, 0, "AVAILABLE", "GOOD"});
        }

        jdbcTemplate.batchUpdate(sql, rows);
        log.info("Successfully batch seeded {} equipment items across {} teams.", rows.size(), teamIds.size());
    }

    private void seedTeamMembers() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM team_members", Integer.class);
        if (count != null && count > 0) {
            log.info("team_members already contains {} records.", count);
            return;
        }

        List<Map<String, Object>> teams = jdbcTemplate.queryForList("SELECT id, team_name, location FROM rescue_teams");
        if (teams.isEmpty()) return;

        String sql = "INSERT INTO team_members (name, role, speciality, phone, available, team_id, is_leader, skills, certifications, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        Timestamp now = Timestamp.valueOf(LocalDateTime.now().minusMonths(6));

        List<Object[]> rows = new java.util.ArrayList<>();
        for (Map<String, Object> t : teams) {
            long teamId = Long.parseLong(t.get("id").toString());
            String loc = t.get("location") != null ? t.get("location").toString() : "District";

            rows.add(new Object[]{"Capt. Commander (" + loc + ")", "Team Leader", "Disaster Response", "98765" + String.format("%05d", teamId % 100000), true, teamId, true, "Leadership, Search & Rescue, ICS", "NDRF Certified Incident Commander", now});
            rows.add(new Object[]{"Responder A (" + loc + ")", "Rescue Specialist", "Water & Collapse Rescue", "98764" + String.format("%05d", teamId % 100000), true, teamId, false, "Heavy Rescue, Shoring, Rope Access", "Civil Defence Rescue Level 2", now});
            rows.add(new Object[]{"Paramedic B (" + loc + ")", "Emergency Medic", "Trauma & First Aid", "98763" + String.format("%05d", teamId % 100000), true, teamId, false, "Triage, ALS, Trauma Care", "Paramedic EMT-A", now});
        }

        jdbcTemplate.batchUpdate(sql, rows);
        log.info("Successfully batch seeded {} team members across {} teams.", rows.size(), teams.size());
    }

    private void resetPostgresSequences() {
        try {
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('fire_stations', 'id'), coalesce(max(id), 1)) FROM fire_stations");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('warehouses', 'id'), coalesce(max(id), 1)) FROM warehouses");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('resource_catalog', 'id'), coalesce(max(id), 1)) FROM resource_catalog");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('warehouse_stock', 'id'), coalesce(max(id), 1)) FROM warehouse_stock");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('disasters', 'id'), coalesce(max(id), 1)) FROM disasters");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('rescue_vehicles', 'id'), coalesce(max(id), 1)) FROM rescue_vehicles");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('rescue_equipment', 'id'), coalesce(max(id), 1)) FROM rescue_equipment");
            jdbcTemplate.execute("SELECT setval(pg_get_serial_sequence('team_members', 'id'), coalesce(max(id), 1)) FROM team_members");
            log.info("Reset Postgres ID sequences successfully.");
        } catch (Exception ignored) {
            // Ignored on H2
        }
    }
}
