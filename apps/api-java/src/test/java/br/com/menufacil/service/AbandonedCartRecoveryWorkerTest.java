package br.com.menufacil.service;

import br.com.menufacil.config.observability.MetricsService;
import br.com.menufacil.domain.models.AbandonedCart;
import br.com.menufacil.domain.models.Customer;
import br.com.menufacil.dto.CreateNotificationRequest;
import br.com.menufacil.dto.NotificationResponse;
import br.com.menufacil.repository.AbandonedCartRepository;
import br.com.menufacil.repository.CustomerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AbandonedCartRecoveryWorkerTest {

    @Mock private AbandonedCartRepository abandonedCartRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private NotificationService notificationService;
    @Mock private MetricsService metricsService;

    @InjectMocks
    private AbandonedCartRecoveryWorker worker;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        // @Value nao roda fora do Spring context — setar manualmente o threshold.
        worker.setThresholdHours(2);
    }

    @Test
    void shouldEnviarNotificacaoViaWhatsappQuandoClienteTemPhone() {
        // Arrange
        UUID tenantId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        AbandonedCart cart = buildCart(tenantId, customerId, new BigDecimal("75.50"));
        Customer customer = buildCustomer("Maria Silva", "+5511987654321", "maria@example.com");

        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of(cart));
        when(customerRepository.findById(customerId)).thenReturn(Optional.of(customer));
        when(notificationService.create(eq(tenantId), any(CreateNotificationRequest.class)))
                .thenReturn(NotificationResponse.builder().build());

        // Act
        worker.processRecoverableCarts();

        // Assert
        ArgumentCaptor<CreateNotificationRequest> requestCaptor =
                ArgumentCaptor.forClass(CreateNotificationRequest.class);
        verify(notificationService).create(eq(tenantId), requestCaptor.capture());

        CreateNotificationRequest sent = requestCaptor.getValue();
        assertThat(sent.getChannel()).isEqualTo("whatsapp");
        assertThat(sent.getRecipient()).isEqualTo("+5511987654321");
        assertThat(sent.getContent()).contains("Maria").contains("75.5");

        assertThat(cart.isNotificationSent()).isTrue();
        verify(abandonedCartRepository).save(cart);
        verify(metricsService).incrementAbandonedCartRecovery("sent", 1);
    }

    @Test
    void shouldUsarEmailQuandoClienteSoTemEmail() {
        // Arrange
        UUID tenantId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        AbandonedCart cart = buildCart(tenantId, customerId, new BigDecimal("100.00"));
        Customer customer = buildCustomer("Joao", null, "joao@example.com");

        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of(cart));
        when(customerRepository.findById(customerId)).thenReturn(Optional.of(customer));
        when(notificationService.create(eq(tenantId), any(CreateNotificationRequest.class)))
                .thenReturn(NotificationResponse.builder().build());

        // Act
        worker.processRecoverableCarts();

        // Assert
        ArgumentCaptor<CreateNotificationRequest> requestCaptor =
                ArgumentCaptor.forClass(CreateNotificationRequest.class);
        verify(notificationService).create(eq(tenantId), requestCaptor.capture());

        CreateNotificationRequest sent = requestCaptor.getValue();
        assertThat(sent.getChannel()).isEqualTo("email");
        assertThat(sent.getRecipient()).isEqualTo("joao@example.com");
        assertThat(cart.isNotificationSent()).isTrue();
    }

    @Test
    void shouldPularEContarSkipQuandoClienteSemContato() {
        // Arrange
        UUID tenantId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        AbandonedCart cart = buildCart(tenantId, customerId, new BigDecimal("30.00"));
        Customer customer = buildCustomer("Sem Contato", "", "  ");

        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of(cart));
        when(customerRepository.findById(customerId)).thenReturn(Optional.of(customer));

        // Act
        worker.processRecoverableCarts();

        // Assert — nada de notificacao, nada de save, metric de skip incrementado
        verify(notificationService, never()).create(any(), any());
        verify(abandonedCartRepository, never()).save(any());
        verify(metricsService).incrementAbandonedCartRecovery("skipped_no_contact", 1);
        assertThat(cart.isNotificationSent()).isFalse();
    }

    @Test
    void shouldPularQuandoCustomerNaoEncontrado() {
        // Arrange — customer foi deletado mas o cart ainda esta no banco
        UUID tenantId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        AbandonedCart cart = buildCart(tenantId, customerId, new BigDecimal("40.00"));

        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of(cart));
        when(customerRepository.findById(customerId)).thenReturn(Optional.empty());

        // Act
        worker.processRecoverableCarts();

        // Assert
        verify(notificationService, never()).create(any(), any());
        verify(abandonedCartRepository, never()).save(any());
        verify(metricsService).incrementAbandonedCartRecovery("skipped_no_customer", 1);
    }

    @Test
    void shouldContinuarProcessandoApesDeErroEmUmCart() {
        // Arrange — 3 carts; o do meio quebra no notificationService
        UUID tenantId = UUID.randomUUID();
        UUID customer1Id = UUID.randomUUID();
        UUID customer2Id = UUID.randomUUID();
        UUID customer3Id = UUID.randomUUID();

        AbandonedCart cart1 = buildCart(tenantId, customer1Id, new BigDecimal("10.00"));
        AbandonedCart cart2 = buildCart(tenantId, customer2Id, new BigDecimal("20.00"));
        AbandonedCart cart3 = buildCart(tenantId, customer3Id, new BigDecimal("30.00"));

        Customer c1 = buildCustomer("Ana", "+5511111111111", null);
        Customer c2 = buildCustomer("Bia", "+5511222222222", null);
        Customer c3 = buildCustomer("Cris", "+5511333333333", null);

        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of(cart1, cart2, cart3));
        when(customerRepository.findById(customer1Id)).thenReturn(Optional.of(c1));
        when(customerRepository.findById(customer2Id)).thenReturn(Optional.of(c2));
        when(customerRepository.findById(customer3Id)).thenReturn(Optional.of(c3));

        when(notificationService.create(eq(tenantId), any(CreateNotificationRequest.class)))
                .thenReturn(NotificationResponse.builder().build())
                .thenThrow(new RuntimeException("evolution api fora"))
                .thenReturn(NotificationResponse.builder().build());

        // Act
        worker.processRecoverableCarts();

        // Assert
        // 3 tentativas no service, mas so cart1 e cart3 marcam notificationSent=true
        verify(notificationService, org.mockito.Mockito.times(3))
                .create(eq(tenantId), any(CreateNotificationRequest.class));
        assertThat(cart1.isNotificationSent()).isTrue();
        assertThat(cart2.isNotificationSent()).isFalse();
        assertThat(cart3.isNotificationSent()).isTrue();

        verify(abandonedCartRepository).save(cart1);
        verify(abandonedCartRepository, never()).save(cart2);
        verify(abandonedCartRepository).save(cart3);

        verify(metricsService).incrementAbandonedCartRecovery("sent", 2);
        verify(metricsService).incrementAbandonedCartRecovery("error", 1);
    }

    @Test
    void shouldNaoEmitirMetricasQuandoNadaParaProcessar() {
        // Arrange — nenhum cart candidato
        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of());

        // Act
        worker.processRecoverableCarts();

        // Assert — sem metric ruidosa de zero
        verifyNoInteractions(customerRepository, notificationService);
        verify(metricsService, never()).incrementAbandonedCartRecovery(anyString(), anyLong());
    }

    @Test
    void shouldUsarThresholdHorasConfiguradoNoCutoff() {
        // Arrange — threshold de 5h
        worker.setThresholdHours(5);
        when(abandonedCartRepository.findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(any(LocalDateTime.class)))
                .thenReturn(List.of());
        LocalDateTime beforeRun = LocalDateTime.now();

        // Act
        worker.processRecoverableCarts();

        LocalDateTime afterRun = LocalDateTime.now();

        // Assert — cutoff passado pro repositorio deve estar entre (beforeRun-5h) e (afterRun-5h)
        ArgumentCaptor<LocalDateTime> cutoffCaptor = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(abandonedCartRepository).findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(cutoffCaptor.capture());

        LocalDateTime cutoff = cutoffCaptor.getValue();
        assertThat(cutoff).isBetween(
                beforeRun.minusHours(5).minusSeconds(1),
                afterRun.minusHours(5).plusSeconds(1));
    }

    // -------------------------------------------------------------------------

    private AbandonedCart buildCart(UUID tenantId, UUID customerId, BigDecimal total) {
        AbandonedCart cart = new AbandonedCart();
        cart.setId(UUID.randomUUID());
        cart.setTenantId(tenantId);
        cart.setCustomerId(customerId);
        cart.setTotal(total);
        cart.setItems(List.of());
        cart.setRecovered(false);
        cart.setNotificationSent(false);
        return cart;
    }

    private Customer buildCustomer(String name, String phone, String email) {
        Customer c = new Customer();
        c.setId(UUID.randomUUID());
        c.setName(name);
        c.setPhone(phone);
        c.setEmail(email);
        return c;
    }
}
