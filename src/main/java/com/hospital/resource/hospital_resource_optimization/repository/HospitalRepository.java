
package com.hospital.resource.hospital_resource_optimization.repository;

import com.hospital.resource.hospital_resource_optimization.entity.Hospital;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HospitalRepository
        extends JpaRepository<Hospital, Long> {
}
