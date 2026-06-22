package br.com.menufacil.repository;

import br.com.menufacil.domain.models.CustomerAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomerAddressRepository extends JpaRepository<CustomerAddress, UUID> {

    List<CustomerAddress> findByCustomerIdAndTenantId(UUID customerId, UUID tenantId);

    Optional<CustomerAddress> findByIdAndCustomerIdAndTenantId(UUID id, UUID customerId, UUID tenantId);
}
