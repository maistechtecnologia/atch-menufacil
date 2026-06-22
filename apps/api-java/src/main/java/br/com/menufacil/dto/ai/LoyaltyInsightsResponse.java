package br.com.menufacil.dto.ai;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;

/**
 * Resposta do endpoint GET /ai/loyalty-insights.
 * Shape exato definido no contrato ai-module-contract.md.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record LoyaltyInsightsResponse(
        Instant generatedAt,
        List<TierSuggestion> tierSuggestions,
        List<AtRiskCustomer> atRiskCustomers,
        List<PersonalizedOffer> personalizedOffers,
        String summary
) {

    public record TierSuggestion(
            String name,
            int minPoints,
            List<String> benefits,
            String rationale
    ) {}

    public record AtRiskCustomer(
            String customerId,
            String name,
            int lastOrderDays,
            String suggestedAction
    ) {}

    public record PersonalizedOffer(
            String segment,
            String offer,
            String rationale
    ) {}
}
