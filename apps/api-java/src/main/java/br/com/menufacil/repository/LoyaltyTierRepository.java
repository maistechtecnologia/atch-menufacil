package br.com.menufacil.repository;

import br.com.menufacil.domain.models.LoyaltyTier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LoyaltyTierRepository extends JpaRepository<LoyaltyTier, UUID> {

    List<LoyaltyTier> findByTenantIdOrderBySortOrderAscMinPointsAsc(UUID tenantId);

    long countByTenantId(UUID tenantId);
}
