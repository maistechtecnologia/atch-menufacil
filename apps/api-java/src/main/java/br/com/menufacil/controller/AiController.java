package br.com.menufacil.controller;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.ai.LoyaltyInsightsResponse;
import br.com.menufacil.dto.ai.SalesInsightsResponse;
import br.com.menufacil.service.ai.AiInsightsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Endpoints de IA para insights de vendas e fidelidade.
 * Tenant-scoped via X-Tenant-Slug header (resolvido pelo TenantFilterConfig).
 * Acesso restrito a usuários autenticados (JWT) — mesma política dos demais endpoints admin.
 */
@Slf4j
@Tag(name = "AI", description = "Insights de IA para o restaurante")
@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiInsightsService aiInsightsService;

    /**
     * Retorna insights de vendas gerados pelo DeepSeek com base em dados reais do tenant.
     * Cache de ~1h por tenant. Requer DEEPSEEK_API_KEY configurada (senão 503).
     */
    @Operation(summary = "Insights de vendas (IA)")
    @GetMapping("/sales-insights")
    public ResponseEntity<SalesInsightsResponse> salesInsights() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        log.debug("GET /ai/sales-insights tenant={}", tenantId);
        SalesInsightsResponse response = aiInsightsService.getSalesInsights(tenantId);
        return ResponseEntity.ok(response);
    }

    /**
     * Retorna insights do programa de fidelidade gerados pelo DeepSeek.
     * Inclui sugestões de tiers, clientes em risco e ofertas personalizadas.
     * Cache de ~1h por tenant. Requer DEEPSEEK_API_KEY configurada (senão 503).
     */
    @Operation(summary = "Insights de fidelidade (IA)")
    @GetMapping("/loyalty-insights")
    public ResponseEntity<LoyaltyInsightsResponse> loyaltyInsights() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        log.debug("GET /ai/loyalty-insights tenant={}", tenantId);
        LoyaltyInsightsResponse response = aiInsightsService.getLoyaltyInsights(tenantId);
        return ResponseEntity.ok(response);
    }
}
