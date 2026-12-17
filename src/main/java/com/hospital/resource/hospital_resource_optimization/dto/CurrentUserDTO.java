package com.hospital.resource.hospital_resource_optimization.dto;

public record CurrentUserDTO(
        Long id,
        String username,
        String role,
        Long hospitalId,
        String hospitalName
) {
}
