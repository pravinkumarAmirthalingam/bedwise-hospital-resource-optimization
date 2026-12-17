package com.hospital.resource.hospital_resource_optimization.dto;

import java.time.Instant;
import java.util.List;

public record PublicHospitalAvailabilityDTO(
        Long id,
        String name,
        String location,
        String phone,
        long totalBeds,
        long availableBeds,
        long occupiedBeds,
        List<PublicBedTypeAvailabilityDTO> bedTypes,
        Instant checkedAt
) {
}
