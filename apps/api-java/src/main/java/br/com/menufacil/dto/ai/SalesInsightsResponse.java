package br.com.menufacil.dto.ai;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;

/**
 * Resposta do endpoint GET /ai/sales-insights.
 * Shape exato definido no contrato ai-module-contract.md.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SalesInsightsResponse(
        Instant generatedAt,
        List<BestDay> bestDays,
        List<BestHour> bestHours,
        List<DemandForecast> demandForecast,
        List<PromotionSuggestion> promotionSuggestions,
        String summary
) {

    public record BestDay(
            String day,
            String label,
            int score,
            String reason
    ) {}

    public record BestHour(
            int hour,
            String label,
            int score
    ) {}

    public record DemandForecast(
            String date,
            String label,
            int expectedOrders,
            double expectedRevenue,
            String confidence
    ) {}

    public record PromotionSuggestion(
            String title,
            String description,
            String suggestedDiscount,
            String targetWindow,
            String rationale
    ) {}
}
