package com.disaster.config;

import com.disaster.entity.Role;
import com.disaster.entity.User;
import com.disaster.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Bootstrap for the {@code postgres} profile.
 *
 * {@link DataSeeder} is deliberately excluded from the postgres profile, so a
 * freshly provisioned PostgreSQL database would otherwise contain zero users.
 * This runner ensures the documented admin and rescue-manager demo accounts
 * exist with their expected roles in the configured database.
 */
@Component
@Order(1)
@Profile("postgres")
public class PostgresAdminSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(PostgresAdminSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PostgresAdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        ensureAccount("admin", "admin@disaster.com", "admin123", Role.ADMIN, false);
        ensureAccount("rescue", "rescue@disaster.com", "rescue123", Role.RESCUE_MANAGER, true);
        ensureAccount("warehouse", "warehouse@disaster.com", "warehouse123", Role.WAREHOUSE_MANAGER, true);
        ensureAccount("hospital_manager", "hospital.manager@disaster.com", "hospital123", Role.HOSPITAL_MANAGER, true);
        ensureAccount("shelter_manager", "shelter.manager@disaster.com", "shelter123", Role.SHELTER_MANAGER, true);
        log.warn("Demo accounts enabled for the postgres profile. Change demo passwords before production use.");
    }

    private User ensureAccount(String username, String email, String rawPassword, Role role, boolean resetPassword) {
        return userRepository.findByUsername(username).map(existing -> {
            boolean changed = false;
            boolean roleChanged = existing.getRole() != role;
            if (roleChanged) {
                existing.setRole(role);
                changed = true;
                log.warn("Bootstrap account '{}' role corrected to {}.", username, role);
            }
            if (resetPassword && roleChanged && !passwordEncoder.matches(rawPassword, existing.getPassword())) {
                existing.setPassword(passwordEncoder.encode(rawPassword));
                changed = true;
                log.warn("Bootstrap password reset for demo account '{}'.", username);
            }
            return changed ? userRepository.save(existing) : existing;
        }).orElseGet(() -> {
            User created = new User(username, email, passwordEncoder.encode(rawPassword), role);
            User saved = userRepository.save(created);
            log.warn("Created demo account '{}' with role {}. Change its password before production use.", username, role);
            return saved;
        });
    }
}
