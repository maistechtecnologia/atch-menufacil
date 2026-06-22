package br.com.menufacil.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Resposta do endpoint /analytics/overview.
 * Shape "nested": cada KPI traz current, previous e change (variação percentual).
 * Maps usam chaves snake_case (ex.: "credit_card", "out_for_delivery") porque
 * o frontend já tem dicionarios de label indexados por esse formato.
 */
public record AnalyticsOverviewResponse(
        KpiDelta revenue,
        KpiDelta orderCount,
        KpiDelta avgTicket,
        KpiDelta cancelRate,
        KpiDelta newCustomers,
        KpiDelta returningCustomers,
        Map<String, Long> ordersByStatus,
        Map<String, Long> ordersByPayment,
        List<RevenueByDay> revenueByDay
) {
    /**
     * KPI com valor atual, valor do periodo anterior e variacao percentual.
     * change: pct = ((current - previous) / previous) * 100, arredondado 1 casa.
     * Se previous = 0 e current > 0, retorna 100. Se ambos zero, retorna 0.
     */
    public record KpiDelta(BigDecimal current, BigDecimal previous, BigDecimal change) {}

    public record RevenueByDay(LocalDate date, BigDecimal revenue) {}
}
