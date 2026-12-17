package com.hospital.resource.hospital_resource_optimization.repository;

import com.hospital.resource.hospital_resource_optimization.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PatientRepository extends JpaRepository<Patient, Long> {
}
