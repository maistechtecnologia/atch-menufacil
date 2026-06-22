package br.com.menufacil.controller;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.domain.enums.OrderStatus;
import br.com.menufacil.domain.models.Order;
import br.com.menufacil.dto.AnalyticsOverviewResponse;
import br.com.menufacil.dto.AnalyticsOverviewResponse.KpiDelta;
import br.com.menufacil.dto.AnalyticsOverviewResponse.RevenueByDay;
import br.com.menufacil.repository.OrderRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Tag(name = "Analytics", description = "Dados analíticos do restaurante")
@RestController
@RequestMapping("/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal ONE_HUNDRED_PCT = new BigDecimal("100.0");

    private final OrderRepository orderRepository;

    @Operation(summary = "Visão geral de métricas")
    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewResponse> overview(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();

        // Periodo atual: default ultimos 30 dias se nao informado.
        LocalDate toDate = parseDateOrDefault(to, LocalDate.now());
        LocalDate fromDate = parseDateOrDefault(from, toDate.minusDays(29));

        LocalDateTime fromStart = fromDate.atStartOfDay();
        LocalDateTime toEnd = toDate.atTime(LocalTime.MAX);

        // Periodo anterior: mesma duracao, imediatamente antes do atual.
        long periodDays = ChronoUnit.DAYS.between(fromDate, toDate) + 1;
        LocalDate prevToDate = fromDate.minusDays(1);
        LocalDate prevFromDate = prevToDate.minusDays(periodDays - 1);
        LocalDateTime prevFromStart = prevFromDate.atStartOfDay();
        LocalDateTime prevToEnd = prevToDate.atTime(LocalTime.MAX);

        List<Order> currentOrders = orderRepository
                .findByTenantIdAndCreatedAtBetween(tenantId, fromStart, toEnd);
        List<Order> previousOrders = orderRepository
                .findByTenantIdAndCreatedAtBetween(tenantId, prevFromStart, prevToEnd);

        // ---- KPIs ----

        BigDecimal currentRevenue = sumRevenue(currentOrders);
        BigDecimal previousRevenue = sumRevenue(previousOrders);

        BigDecimal currentOrderCount = BigDecimal.valueOf(currentOrders.size());
        BigDecimal previousOrderCount = BigDecimal.valueOf(previousOrders.size());

        BigDecimal currentAvgTicket = avgTicket(currentRevenue, currentOrders.size());
        BigDecimal previousAvgTicket = avgTicket(previousRevenue, previousOrders.size());

        BigDecimal currentCancelRate = cancelRate(currentOrders);
        BigDecimal previousCancelRate = cancelRate(previousOrders);

        // newCustomers / returningCustomers: placeholders zerados.
        // Faltam queries dedicadas (primeira compra do cliente no periodo vs. compras anteriores).
        // Mantemos shape correto pra UI nao quebrar; valores reais entram numa proxima iteracao.
        KpiDelta newCustomers = new KpiDelta(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);
        KpiDelta returningCustomers = new KpiDelta(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);

        // ---- Maps de distribuicao (apenas periodo atual) ----

        Map<String, Long> ordersByStatus = groupByStatus(currentOrders);
        Map<String, Long> ordersByPayment = groupByPayment(currentOrders);

        // ---- Serie temporal: receita por dia (somente pedidos nao cancelados) ----

        List<RevenueByDay> revenueByDay = buildRevenueByDay(currentOrders, fromDate, toDate);

        AnalyticsOverviewResponse response = new AnalyticsOverviewResponse(
                new KpiDelta(currentRevenue, previousRevenue, pctChange(currentRevenue, previousRevenue)),
                new KpiDelta(currentOrderCount, previousOrderCount, pctChange(currentOrderCount, previousOrderCount)),
                new KpiDelta(currentAvgTicket, previousAvgTicket, pctChange(currentAvgTicket, previousAvgTicket)),
                new KpiDelta(currentCancelRate, previousCancelRate, pctChange(currentCancelRate, previousCancelRate)),
                newCustomers,
                returningCustomers,
                ordersByStatus,
                ordersByPayment,
                revenueByDay
        );

        return ResponseEntity.ok(response);
    }

    // ---- Helpers ----

    private LocalDate parseDateOrDefault(String raw, LocalDate fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        try {
            return LocalDate.parse(raw);
        } catch (Exception e) {
            log.warn("Data invalida no /analytics/overview: '{}', usando fallback {}", raw, fallback);
            return fallback;
        }
    }

    private BigDecimal sumRevenue(List<Order> orders) {
        return orders.stream()
                .filter(o -> o.getStatus() != OrderStatus.cancelled)
                .map(Order::getTotal)
                .filter(t -> t != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal avgTicket(BigDecimal revenue, int orderCount) {
        if (orderCount == 0) return BigDecimal.ZERO.setScale(2);
        return revenue.divide(BigDecimal.valueOf(orderCount), 2, RoundingMode.HALF_UP);
    }

    private BigDecimal cancelRate(List<Order> orders) {
        if (orders.isEmpty()) return BigDecimal.ZERO.setScale(1);
        long cancelled = orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.cancelled)
                .count();
        return BigDecimal.valueOf(cancelled)
                .multiply(HUNDRED)
                .divide(BigDecimal.valueOf(orders.size()), 1, RoundingMode.HALF_UP);
    }

    private Map<String, Long> groupByStatus(List<Order> orders) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            long count = orders.stream().filter(o -> o.getStatus() == s).count();
            if (count > 0) result.put(s.name(), count);
        }
        return result;
    }

    private Map<String, Long> groupByPayment(List<Order> orders) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Order o : orders) {
            if (o.getPaymentMethod() == null) continue;
            String key = o.getPaymentMethod().name();
            result.merge(key, 1L, Long::sum);
        }
        return result;
    }

    private List<RevenueByDay> buildRevenueByDay(List<Order> orders, LocalDate from, LocalDate to) {
        // Inicia o mapa com todos os dias do periodo zerados pra manter eixo X continuo no grafico.
        Map<LocalDate, BigDecimal> daily = new LinkedHashMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            daily.put(d, BigDecimal.ZERO);
        }
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.cancelled) continue;
            if (o.getTotal() == null || o.getCreatedAt() == null) continue;
            LocalDate day = o.getCreatedAt().toLocalDate();
            daily.merge(day, o.getTotal(), BigDecimal::add);
        }
        List<RevenueByDay> result = new ArrayList<>(daily.size());
        for (Map.Entry<LocalDate, BigDecimal> e : daily.entrySet()) {
            result.add(new RevenueByDay(e.getKey(), e.getValue().setScale(2, RoundingMode.HALF_UP)));
        }
        return result;
    }

    private BigDecimal pctChange(BigDecimal cur, BigDecimal prev) {
        if (prev.compareTo(BigDecimal.ZERO) == 0) {
            return cur.compareTo(BigDecimal.ZERO) > 0 ? ONE_HUNDRED_PCT : BigDecimal.ZERO.setScale(1);
        }
        return cur.subtract(prev)
                .divide(prev, 4, RoundingMode.HALF_UP)
                .multiply(HUNDRED)
                .setScale(1, RoundingMode.HALF_UP);
    }

    // ---- Stubs pra destravar UIs (refatorar pra queries agregadas SQL no futuro) ----

    @Operation(summary = "Analytics por cliente (stub)")
    @GetMapping("/customers")
    public ResponseEntity<java.util.Map<String, Object>> customers(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("totalCustomers", 0);
        resp.put("avgOrderFrequency", 0);
        resp.put("newVsReturning", java.util.List.of());
        resp.put("topCustomers", java.util.List.of());
        resp.put("segments", java.util.Map.of());
        return ResponseEntity.ok(resp);
    }

    @Operation(summary = "Analytics de delivery (stub)")
    @GetMapping("/delivery")
    public ResponseEntity<java.util.Map<String, Object>> delivery(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("avgDeliveryTime", null);
        resp.put("deliveryPersons", java.util.List.of());
        resp.put("zoneStats", java.util.List.of());
        return ResponseEntity.ok(resp);
    }

    @Operation(summary = "Analytics por produto (stub)")
    @GetMapping("/products")
    public ResponseEntity<java.util.Map<String, Object>> products(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("topProducts", java.util.List.of());
        resp.put("categoryBreakdown", java.util.List.of());
        resp.put("profitability", java.util.List.of());
        return ResponseEntity.ok(resp);
    }

    @Operation(summary = "Segmentacao de clientes (stub)")
    @GetMapping("/segments")
    public ResponseEntity<java.util.Map<String, Object>> segments() {
        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("champions", 0);
        resp.put("loyal", 0);
        resp.put("atRisk", 0);
        resp.put("lost", 0);
        resp.put("new", 0);
        return ResponseEntity.ok(resp);
    }
}
