package br.com.menufacil.repository;

import br.com.menufacil.domain.models.AbandonedCart;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AbandonedCartRepository extends JpaRepository<AbandonedCart, UUID> {

    Optional<AbandonedCart> findFirstByTenantIdAndCustomerIdAndRecoveredFalseOrderByCreatedAtDesc(
            UUID tenantId, UUID customerId);

    Page<AbandonedCart> findByTenantIdOrderByCreatedAtDesc(UUID tenantId, Pageable pageable);

    List<AbandonedCart> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);

    long countByTenantId(UUID tenantId);

    long countByTenantIdAndRecoveredTrue(UUID tenantId);

    List<AbandonedCart> findByTenantIdAndRecoveredFalse(UUID tenantId);

    /**
     * Carrinhos candidatos a disparo de notificacao de recovery:
     * abandonados antes de {@code cutoff}, ainda nao recuperados e ainda sem
     * notificacao gerada. Consultado cross-tenant pelo
     * {@link br.com.menufacil.service.AbandonedCartRecoveryWorker} — o filtro
     * de tenant esta desativado nesse contexto (scheduler sem TenantContext).
     */
    List<AbandonedCart> findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(
            LocalDateTime cutoff);
}
