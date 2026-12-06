package br.com.menufacil.integration;

import br.com.menufacil.domain.enums.OrderType;
import br.com.menufacil.domain.models.Order;
import br.com.menufacil.domain.models.OrderItem;
import br.com.menufacil.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

class OrderItemsForAiIT extends BaseIntegrationTest {
    @Autowired private OrderRepository orders;
    @Autowired private PlatformTransactionManager transactions;

    @Test
    void shouldReadItemsAfterRepositoryTransactionHasClosed() {
        UUID tenant = UUID.randomUUID();
        UUID id = new TransactionTemplate(transactions).execute(status -> {
            Order order = new Order();
            order.setTenantId(tenant);
            order.setOrderType(OrderType.pickup);
            order.setSubtotal(new BigDecimal("30.00"));
            order.setTotal(new BigDecimal("30.00"));
            OrderItem item = new OrderItem();
            item.setProductName("Produto de teste IA");
            item.setQuantity(2);
            item.setUnitPrice(new BigDecimal("15.00"));
            item.setOrder(order);
            order.getItems().add(item);
            return orders.saveAndFlush(order).getId();
        });
        try {
            var result = orders.findWithItemsByTenantIdAndCreatedAtBetween(
                    tenant, LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1));
            assertEquals(1, result.size());
            assertEquals("Produto de teste IA", result.getFirst().getItems().getFirst().getProductName());
        } finally {
            orders.deleteById(id);
        }
    }
}
