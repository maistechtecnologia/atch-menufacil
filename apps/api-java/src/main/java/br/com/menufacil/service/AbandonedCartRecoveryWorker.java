package br.com.menufacil.service;

import br.com.menufacil.config.observability.MetricsService;
import br.com.menufacil.domain.enums.NotificationChannel;
import br.com.menufacil.domain.models.AbandonedCart;
import br.com.menufacil.domain.models.Customer;
import br.com.menufacil.dto.CreateNotificationRequest;
import br.com.menufacil.repository.AbandonedCartRepository;
import br.com.menufacil.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Worker que dispara notificacao de recuperacao para carrinhos abandonados.
 *
 * <p>Criterios para envio:</p>
 * <ul>
 *   <li>{@code recovered = false} (cliente nao finalizou o pedido)</li>
 *   <li>{@code notification_sent = false} (recovery ainda nao gerado)</li>
 *   <li>{@code created_at} mais antigo que {@code threshold-hours}
 *       (padrao 2h — janela curta o suficiente pra ser util,
 *       longa o suficiente pra nao spamar o cliente que ainda esta navegando)</li>
 *   <li>Cliente associado ainda existe e tem phone (whatsapp) ou email</li>
 * </ul>
 *
 * <p>Canal escolhido: whatsapp se o cliente tem phone, caso contrario email.
 * Phone tem prioridade porque taxa de leitura/conversao de whatsapp e mais alta
 * que email no contexto BR de restaurantes (motivacao dessa migracao).</p>
 *
 * <p>Roda cross-tenant a cada hora (minuto 5). O {@link br.com.menufacil.config.tenant.HibernateTenantFilterAspect}
 * so ativa o filtro quando ha tenant no {@link br.com.menufacil.config.tenant.TenantContext} —
 * scheduler nao seta nada, entao a query ve carrinhos de todos os tenants.</p>
 *
 * <p>Cada cart e processado em try/catch isolado: falha em um nao afeta os demais.
 * Carts que falham ficam com {@code notification_sent = false} e sao re-tentados
 * na proxima execucao.</p>
 *
 * <p>Desabilite via {@code abandoned-cart-recovery.enabled=false} (util em dev/CI).</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "abandoned-cart-recovery.enabled",
        havingValue = "true",
        matchIfMissing = true)
public class AbandonedCartRecoveryWorker {

    @Value("${abandoned-cart-recovery.threshold-hours:2}")
    private int thresholdHours;

    private final AbandonedCartRepository abandonedCartRepository;
    private final CustomerRepository customerRepository;
    private final NotificationService notificationService;
    private final MetricsService metricsService;

    /**
     * Roda a cada hora no minuto 5 (afastado do CleanupWorker das 03h00
     * pra evitar contencao em DB pequeno).
     */
    @Scheduled(cron = "0 5 * * * *")
    @Transactional
    public void processRecoverableCarts() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(thresholdHours);

        List<AbandonedCart> candidates = abandonedCartRepository
                .findByRecoveredFalseAndNotificationSentFalseAndCreatedAtBefore(cutoff);

        int sent = 0;
        int skippedNoCustomer = 0;
        int skippedNoContact = 0;
        int errors = 0;

        for (AbandonedCart cart : candidates) {
            try {
                Optional<Customer> customer = customerRepository.findById(cart.getCustomerId());
                if (customer.isEmpty()) {
                    skippedNoCustomer++;
                    continue;
                }

                CreateNotificationRequest request = buildRequest(customer.get(), cart);
                if (request == null) {
                    skippedNoContact++;
                    continue;
                }

                notificationService.create(cart.getTenantId(), request);
                cart.setNotificationSent(true);
                abandonedCartRepository.save(cart);
                sent++;
            } catch (RuntimeException ex) {
                errors++;
                log.error("AbandonedCartRecovery: falha ao processar cart {} (tenant {}): {}",
                        cart.getId(), cart.getTenantId(), ex.getMessage());
            }
        }

        if (sent > 0) metricsService.incrementAbandonedCartRecovery("sent", sent);
        if (skippedNoCustomer > 0) metricsService.incrementAbandonedCartRecovery("skipped_no_customer", skippedNoCustomer);
        if (skippedNoContact > 0) metricsService.incrementAbandonedCartRecovery("skipped_no_contact", skippedNoContact);
        if (errors > 0) metricsService.incrementAbandonedCartRecovery("error", errors);

        log.info("AbandonedCartRecovery: {} sent, {} sem cliente, {} sem contato, {} erros (cutoff {}h, total candidatos {})",
                sent, skippedNoCustomer, skippedNoContact, errors, thresholdHours, candidates.size());
    }

    private CreateNotificationRequest buildRequest(Customer customer, AbandonedCart cart) {
        String channel;
        String recipient;

        if (notBlank(customer.getPhone())) {
            channel = NotificationChannel.whatsapp.name();
            recipient = customer.getPhone();
        } else if (notBlank(customer.getEmail())) {
            channel = NotificationChannel.email.name();
            recipient = customer.getEmail();
        } else {
            return null;
        }

        CreateNotificationRequest request = new CreateNotificationRequest();
        request.setChannel(channel);
        request.setRecipient(recipient);
        request.setContent(buildContent(customer, cart));
        return request;
    }

    private String buildContent(Customer customer, AbandonedCart cart) {
        String firstName = firstNameOf(customer.getName());
        return String.format(
                "Olá %s! Você esqueceu itens no carrinho (total R$ %s). Volte e finalize seu pedido!",
                firstName, cart.getTotal());
    }

    private String firstNameOf(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return "cliente";
        }
        int space = fullName.indexOf(' ');
        return space > 0 ? fullName.substring(0, space) : fullName;
    }

    private boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    /**
     * Hook para testes ajustarem o threshold sem precisar de Spring context.
     * Producao usa o {@code @Value} resolution normal.
     */
    void setThresholdHours(int thresholdHours) {
        this.thresholdHours = thresholdHours;
    }
}
