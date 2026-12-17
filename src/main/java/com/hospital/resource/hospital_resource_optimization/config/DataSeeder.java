package com.hospital.resource.hospital_resource_optimization.config;

import com.hospital.resource.hospital_resource_optimization.entity.Hospital;
import com.hospital.resource.hospital_resource_optimization.entity.Role;
import com.hospital.resource.hospital_resource_optimization.entity.User;
import com.hospital.resource.hospital_resource_optimization.repository.HospitalRepository;
import com.hospital.resource.hospital_resource_optimization.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedUsers(
            UserRepository userRepository,
            HospitalRepository hospitalRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {
            Hospital defaultHospital = hospitalRepository.findAll().stream().findFirst().orElseGet(() -> {
                Hospital h = new Hospital();
                h.setName("City General Hospital");
                h.setLocation("Main Campus, Wing A");
                h.setPhone("+91-80-2630-4050");
                return hospitalRepository.save(h);
            });

            createOrUpdateUser(
                    userRepository, passwordEncoder,
                    "superadmin", "superAdmin@123", Role.SUPER_ADMIN, null);

            createOrUpdateUser(
                    userRepository, passwordEncoder,
                    "hospitaladmin", "hospitalAdmin@123", Role.HOSPITAL_ADMIN,
                    findHospital(hospitalRepository, "City General Hospital", defaultHospital));

            createHospitalAdmin(
                    userRepository, passwordEncoder, hospitalRepository,
                    "apollo_admin", "Apollo General Hospital");
            createHospitalAdmin(
                    userRepository, passwordEncoder, hospitalRepository,
                    "citycare_admin", "City Care Hospital");
            createHospitalAdmin(
                    userRepository, passwordEncoder, hospitalRepository,
                    "greenvalley_admin", "Green Valley Hospital");
            createHospitalAdmin(
                    userRepository, passwordEncoder, hospitalRepository,
                    "sunrise_admin", "Sunrise Medical Center");
            createHospitalAdmin(
                    userRepository, passwordEncoder, hospitalRepository,
                    "metro_admin", "Metro Health Hospital");

            createOrUpdateUser(
                    userRepository, passwordEncoder,
                    "publicuser", "publicUser@123", Role.PUBLIC_USER, null);
        };
    }

    private void createHospitalAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            HospitalRepository hospitalRepository,
            String username,
            String hospitalName) {

        Hospital hospital = hospitalRepository.findAll().stream()
                .filter(item -> hospitalName.equalsIgnoreCase(item.getName()))
                .findFirst()
                .orElse(null);

        if (hospital == null) {
            return;
        }

        createOrUpdateUser(
                userRepository,
                passwordEncoder,
                username,
                "hospitalAdmin@123",
                Role.HOSPITAL_ADMIN,
                hospital);
    }

    private Hospital findHospital(
            HospitalRepository hospitalRepository,
            String name,
            Hospital fallback) {

        return hospitalRepository.findAll().stream()
                .filter(item -> name.equalsIgnoreCase(item.getName()))
                .findFirst()
                .orElse(fallback);
    }

    private void createOrUpdateUser(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            String username,
            String rawPassword,
            Role role,
            Hospital hospital) {

        User user = userRepository.findByUsername(username)
                .orElseGet(User::new);

        user.setUsername(username);
        user.setRole(role);

        if (hospital != null) {
            user.setHospital(hospital);
        }

        String storedPassword = user.getPassword();

        // Hash existing plain-text passwords only once.
        if (storedPassword == null
                || !(storedPassword.startsWith("$2a$")
                || storedPassword.startsWith("$2b$")
                || storedPassword.startsWith("$2y$"))) {

            user.setPassword(passwordEncoder.encode(rawPassword));
        }

        userRepository.save(user);

        System.out.println("User initialized: " + username);
    }
}