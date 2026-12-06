package br.com.menufacil.service.ai;

import br.com.menufacil.domain.enums.OrderStatus;
import br.com.menufacil.domain.exception.AiUnavailableException;
import br.com.menufacil.domain.models.Order;
import br.com.menufacil.repository.CustomerRepository;
import br.com.menufacil.repository.LoyaltyTierRepository;
import br.com.menufacil.repository.OrderRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.hibernate.LazyInitializationException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AiInsightsServiceTest {
    @Test
    void shouldNotCallOrCacheAiWhenSalesDataCannotBePrepared() {
        OrderRepository orders = mock(OrderRepository.class);
        DeepSeekClient client = mock(DeepSeekClient.class);
        AiInsightsService service = new AiInsightsService(orders, mock(CustomerRepository.class),
                mock(LoyaltyTierRepository.class), client, new ObjectMapper());
        Order broken = mock(Order.class);
        when(broken.getStatus()).thenReturn(OrderStatus.picked_up);
        when(broken.getCreatedAt()).thenReturn(LocalDateTime.now());
        when(broken.getTotal()).thenReturn(BigDecimal.TEN);
        when(broken.getItems()).thenThrow(new LazyInitializationException("detached order"));
        when(orders.findWithItemsByTenantIdAndCreatedAtBetween(any(), any(), any()))
                .thenReturn(List.of(broken, broken, broken, broken, broken));
        UUID tenant = UUID.randomUUID();

        assertThrows(AiUnavailableException.class, () -> service.getSalesInsights(tenant));
        assertThrows(AiUnavailableException.class, () -> service.getSalesInsights(tenant));
        verifyNoInteractions(client);
    }
}
