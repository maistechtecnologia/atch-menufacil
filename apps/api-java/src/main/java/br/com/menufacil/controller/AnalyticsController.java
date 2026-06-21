package br.com.menufacil.controller;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.domain.enums.OrderStatus;
import br.com.menufacil.dto.AnalyticsOverviewResponse;
import br.com.menufacil.repository.OrderRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Slf4j
@Tag(name = "Analytics", description = "Dados analíticos do restaurante")
@RestController
@RequestMapping("/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final OrderRepository orderRepository;

    @Operation(summary = "Visão geral de métricas")
    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewResponse> overview(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();

        // Dados simplificados/mockados por enquanto
        // Em produção, usar queries agregadas com from/to
        long totalOrders = orderRepository.countByTenantId(tenantId);
        long cancelledOrders = orderRepository.countByTenantIdAndStatus(tenantId, OrderStatus.cancelled);

        BigDecimal revenue = BigDecimal.valueOf(totalOrders * 45.50).setScale(2, RoundingMode.HALF_UP);
        BigDecimal avgTicket = totalOrders > 0
                ? revenue.divide(BigDecimal.valueOf(totalOrders), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        double cancelRate = totalOrders > 0
                ? (double) cancelledOrders / totalOrders * 100
                : 0.0;

        // Período anterior (mock simplificado)
        BigDecimal previousRevenue = revenue.multiply(BigDecimal.valueOf(0.85)).setScale(2, RoundingMode.HALF_UP);
        long previousOrders = (long) (totalOrders * 0.9);
        BigDecimal previousAvgTicket = previousOrders > 0
                ? previousRevenue.divide(BigDecimal.valueOf(previousOrders), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        double previousCancelRate = cancelRate * 1.1;

        return ResponseEntity.ok(AnalyticsOverviewResponse.builder()
                .revenue(revenue)
                .previousRevenue(previousRevenue)
                .orders(totalOrders)
                .previousOrders(previousOrders)
                .avgTicket(avgTicket)
                .previousAvgTicket(previousAvgTicket)
                .cancelRate(cancelRate)
                .previousCancelRate(previousCancelRate)
                .build());
    }

    // ---- Stubs pra destravar UIs (refatorar pra queries agregadas SQL no futuro) ----

    @Operation(summary = "Analytics por cliente (stub)")
    @GetMapping("/customers")
    public ResponseEntity<java.util.Map<String, Object>> customers(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("new_customers", 0);
        resp.put("returning_customers", 0);
        resp.put("avg_ltv", 0);
        resp.put("top_customers", java.util.List.of());
        return ResponseEntity.ok(resp);
    }

    @Operation(summary = "Analytics de delivery (stub)")
    @GetMapping("/delivery")
    public ResponseEntity<java.util.Map<String, Object>> delivery(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("total_deliveries", 0);
        resp.put("avg_delivery_time", 0);
        resp.put("on_time_rate", 0);
        resp.put("delivery_persons", java.util.List.of());
        return ResponseEntity.ok(resp);
    }

    @Operation(summary = "Analytics por produto (stub)")
    @GetMapping("/products")
    public ResponseEntity<java.util.Map<String, Object>> products(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("top_products", java.util.List.of());
        resp.put("worst_products", java.util.List.of());
        resp.put("by_category", java.util.List.of());
        return ResponseEntity.ok(resp);
    }

    @Operation(summary = "Segmentacao de clientes (stub)")
    @GetMapping("/segments")
    public ResponseEntity<java.util.Map<String, Object>> segments() {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("vip", 0);
        resp.put("regular", 0);
        resp.put("at_risk", 0);
        resp.put("inactive", 0);
        resp.put("new", 0);
        return ResponseEntity.ok(resp);
    }
}
