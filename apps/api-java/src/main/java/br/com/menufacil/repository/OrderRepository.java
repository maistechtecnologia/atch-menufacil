package br.com.menufacil.repository;

import br.com.menufacil.domain.enums.OrderStatus;
import br.com.menufacil.domain.models.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {
    List<Order> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Order> findByTenantIdAndStatus(UUID tenantId, OrderStatus status);
    List<Order> findByTenantIdAndStatusInAndCreatedAtAfter(UUID tenantId, List<OrderStatus> statuses, LocalDateTime date);
    List<Order> findByTenantIdAndCustomerIdOrderByCreatedAtDesc(UUID tenantId, UUID customerId);
    List<Order> findByTenantIdAndIdIn(UUID tenantId, List<UUID> ids);
    List<Order> findByTenantIdAndCreatedAtBetween(UUID tenantId, LocalDateTime from, LocalDateTime to);
    @EntityGraph(attributePaths = "items")
    List<Order> findWithItemsByTenantIdAndCreatedAtBetween(UUID tenantId, LocalDateTime from, LocalDateTime to);
    List<Order> findByTableIdAndCreatedAtBetween(UUID tableId, LocalDateTime from, LocalDateTime to);
    List<Order> findByTableIdAndCreatedAtAfter(UUID tableId, LocalDateTime from);
    long countByTenantId(UUID tenantId);
    long countByTenantIdAndStatus(UUID tenantId, OrderStatus status);

    // Conta quantos pedidos ainda nao finalizados estao atribuidos ao entregador.
    // Usado pelo auto-assign para escolher o entregador com menor carga.
    long countByTenantIdAndDeliveryPersonIdAndStatusIn(
            UUID tenantId, UUID deliveryPersonId, List<OrderStatus> statuses);
}
