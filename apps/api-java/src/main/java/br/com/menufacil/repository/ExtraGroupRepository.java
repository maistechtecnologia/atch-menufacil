package br.com.menufacil.repository;

import br.com.menufacil.domain.models.ExtraGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ExtraGroupRepository extends JpaRepository<ExtraGroup, UUID> {

    List<ExtraGroup> findByTenantIdOrderByNameAsc(UUID tenantId);
}
