package com.hospital.resource.hospital_resource_optimization.service;

import com.hospital.resource.hospital_resource_optimization.dto.PublicBedTypeAvailabilityDTO;
import com.hospital.resource.hospital_resource_optimization.dto.PublicHospitalAvailabilityDTO;
import com.hospital.resource.hospital_resource_optimization.entity.Bed;
import com.hospital.resource.hospital_resource_optimization.entity.Hospital;
import com.hospital.resource.hospital_resource_optimization.repository.BedRepository;
import com.hospital.resource.hospital_resource_optimization.repository.HospitalRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PublicAvailabilityService {

    private final HospitalRepository hospitalRepository;
    private final BedRepository bedRepository;

    public PublicAvailabilityService(
            HospitalRepository hospitalRepository,
            BedRepository bedRepository) {
        this.hospitalRepository = hospitalRepository;
        this.bedRepository = bedRepository;
    }

    public List<PublicHospitalAvailabilityDTO> getHospitals() {
        return hospitalRepository.findAll().stream()
                .map(this::buildAvailability)
                .toList();
    }

    public PublicHospitalAvailabilityDTO getHospital(Long hospitalId) {
        Hospital hospital = hospitalRepository.findById(hospitalId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Hospital not found"));
        return buildAvailability(hospital);
    }

    private PublicHospitalAvailabilityDTO buildAvailability(Hospital hospital) {
        List<Bed> beds = bedRepository.findByHospital_Id(hospital.getId());
        Map<String, PublicBedTypeAvailabilityDTO> bedTypes = new LinkedHashMap<>();
        long availableBeds = 0;
        long occupiedBeds = 0;

        for (Bed bed : beds) {
            String type = bed.getType() == null || bed.getType().isBlank()
                    ? "General"
                    : bed.getType().trim();
            PublicBedTypeAvailabilityDTO current = bedTypes.get(type);
            long total = current == null ? 0 : current.total();
            long available = current == null ? 0 : current.available();
            boolean isAvailable = "AVAILABLE".equalsIgnoreCase(bed.getStatus());
            boolean isOccupied = "OCCUPIED".equalsIgnoreCase(bed.getStatus());

            if (isAvailable) {
                availableBeds++;
                available++;
            }
            if (isOccupied) {
                occupiedBeds++;
            }

            bedTypes.put(type, new PublicBedTypeAvailabilityDTO(
                    type,
                    total + 1,
                    available));
        }

        return new PublicHospitalAvailabilityDTO(
                hospital.getId(),
                hospital.getName(),
                hospital.getLocation(),
                hospital.getPhone(),
                beds.size(),
                availableBeds,
                occupiedBeds,
                bedTypes.values().stream().toList(),
                Instant.now());
    }
}
