package com.hospital.resource.hospital_resource_optimization.repository;

import com.hospital.resource.hospital_resource_optimization.entity.Admission;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdmissionRepository extends JpaRepository<Admission,Long> {
}
