package com.hospital.resource.hospital_resource_optimization.controller;

import com.hospital.resource.hospital_resource_optimization.dto.CurrentUserDTO;
import com.hospital.resource.hospital_resource_optimization.entity.User;
import com.hospital.resource.hospital_resource_optimization.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
public class IdentityController {

    private final UserRepository userRepository;

    public IdentityController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public CurrentUserDTO getCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required");
        }

        User user = userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"));

        Long hospitalId = null;
        String hospitalName = null;
        if (user.getHospital() != null) {
            hospitalId = user.getHospital().getId();
            hospitalName = user.getHospital().getName();
        }

        return new CurrentUserDTO(
                user.getId(),
                user.getUsername(),
                user.getRole().name(),
                hospitalId,
                hospitalName);
    }
}
