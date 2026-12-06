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
    @Test
    void shouldProvideForecastDatesAndUseServerGenerationTimestamp() throws Exception {
        OrderRepository orders = mock(OrderRepository.class);
        DeepSeekClient client = mock(DeepSeekClient.class);
        ObjectMapper mapper = new ObjectMapper().findAndRegisterModules();
        AiInsightsService service = new AiInsightsService(orders, mock(CustomerRepository.class),
                mock(LoyaltyTierRepository.class), client, mapper);
        Order order = new Order();
        order.setStatus(OrderStatus.picked_up);
        order.setCreatedAt(LocalDateTime.now());
        order.setTotal(BigDecimal.TEN);
        br.com.menufacil.domain.models.OrderItem item = new br.com.menufacil.domain.models.OrderItem();
        item.setProductName("Produto teste IA");
        item.setQuantity(1);
        order.getItems().add(item);
        when(orders.findWithItemsByTenantIdAndCreatedAtBetween(any(), any(), any()))
                .thenReturn(List.of(order, order, order, order, order));
        when(client.chat(any(), any())).thenReturn("{\"generatedAt\":\"2000-01-01T00:00:00Z\",\"bestDays\":[],\"bestHours\":[],\"demandForecast\":[],\"promotionSuggestions\":[],\"summary\":\"Analise de teste\"}");
        java.time.Instant before = java.time.Instant.now().minusSeconds(1);
        var response = service.getSalesInsights(UUID.randomUUID());
        var capture = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(client).chat(any(), capture.capture());
        var payload = mapper.readTree(capture.getValue());
        org.junit.jupiter.api.Assertions.assertEquals(java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString(), payload.path("dataReferencia").asText());
        org.junit.jupiter.api.Assertions.assertEquals(7, payload.path("diasParaPrevisao").size());
        org.junit.jupiter.api.Assertions.assertTrue(response.generatedAt().isAfter(before));
    }

}
