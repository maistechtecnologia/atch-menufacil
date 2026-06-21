package br.com.menufacil.repository;

import br.com.menufacil.domain.models.CashRegister;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CashRegisterRepository extends JpaRepository<CashRegister, UUID> {

    /** Turno aberto (closedAt = NULL) do tenant atual, se existir. */
    Optional<CashRegister> findFirstByTenantIdAndClosedAtIsNullOrderByOpenedAtDesc(UUID tenantId);

    /** Historico completo (mais recentes primeiro), pra paginacao futura via Pageable. */
    List<CashRegister> findByTenantIdOrderByOpenedAtDesc(UUID tenantId);
}
