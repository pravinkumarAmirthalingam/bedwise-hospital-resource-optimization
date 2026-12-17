package com.hospital.resource.hospital_resource_optimization.dto;

public record PublicBedTypeAvailabilityDTO(
        String type,
        long total,
        long available
) {
}
