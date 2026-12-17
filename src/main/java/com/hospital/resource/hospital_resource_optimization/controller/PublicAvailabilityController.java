package com.hospital.resource.hospital_resource_optimization.controller;

import com.hospital.resource.hospital_resource_optimization.dto.PublicHospitalAvailabilityDTO;
import com.hospital.resource.hospital_resource_optimization.service.PublicAvailabilityService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicAvailabilityController {

    private final PublicAvailabilityService publicAvailabilityService;

    public PublicAvailabilityController(
            PublicAvailabilityService publicAvailabilityService) {
        this.publicAvailabilityService = publicAvailabilityService;
    }

    @GetMapping("/hospitals")
    public List<PublicHospitalAvailabilityDTO> getHospitals() {
        return publicAvailabilityService.getHospitals();
    }

    @GetMapping("/hospitals/{id}")
    public PublicHospitalAvailabilityDTO getHospital(
            @PathVariable Long id) {
        return publicAvailabilityService.getHospital(id);
    }
}
