package br.com.menufacil.service;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.domain.models.Customer;
import br.com.menufacil.domain.models.LoyaltyTier;
import br.com.menufacil.dto.LoyaltyTierRequest;
import br.com.menufacil.dto.LoyaltyTierResponse;
import br.com.menufacil.repository.CustomerRepository;
import br.com.menufacil.repository.LoyaltyTierRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Servico de tiers do programa de fidelidade.
 * <ul>
 *   <li>CRUD admin via /loyalty/tiers</li>
 *   <li>Seed defaults (Bronze/Prata/Ouro) via /loyalty/tiers/seed</li>
 *   <li>Lookup do tier ativo de um customer via {@link #findMyTier}</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LoyaltyTierService {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final LoyaltyTierRepository loyaltyTierRepository;
    private final CustomerRepository customerRepository;

    public List<LoyaltyTierResponse> findAll(UUID tenantId) {
        return loyaltyTierRepository.findByTenantIdOrderBySortOrderAscMinPointsAsc(tenantId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public LoyaltyTierResponse create(UUID tenantId, LoyaltyTierRequest request) {
        LoyaltyTier tier = new LoyaltyTier();
        tier.setTenantId(tenantId);
        applyFromRequest(tier, request);

        LoyaltyTier saved = loyaltyTierRepository.save(tier);
        log.info("LoyaltyTier criado: {} ({} pontos minimos) no tenant {}",
                saved.getName(), saved.getMinPoints(), tenantId);
        return toResponse(saved);
    }

    @Transactional
    public LoyaltyTierResponse update(UUID id, UUID tenantId, LoyaltyTierRequest request) {
        LoyaltyTier tier = loadOrThrow(id, tenantId);
        applyFromRequest(tier, request);
        return toResponse(loyaltyTierRepository.save(tier));
    }

    @Transactional
    public void delete(UUID id, UUID tenantId) {
        LoyaltyTier tier = loadOrThrow(id, tenantId);
        loyaltyTierRepository.delete(tier);
        log.info("LoyaltyTier deletado: {} no tenant {}", id, tenantId);
    }

    /**
     * Cria tiers padrao Bronze/Prata/Ouro/Platina se o tenant ainda nao tem nenhum.
     * Idempotente — chamadas subsequentes nao duplicam, so retornam o set atual.
     */
    @Transactional
    public List<LoyaltyTierResponse> seedDefaults(UUID tenantId) {
        if (loyaltyTierRepository.countByTenantId(tenantId) > 0) {
            log.info("Tenant {} ja tem tiers — seed ignorado", tenantId);
            return findAll(tenantId);
        }

        List<LoyaltyTier> defaults = List.of(
                buildDefault(tenantId, "Bronze", 0, "1.00", "#CD7F32", 0,
                        List.of("Acesso ao programa de fidelidade")),
                buildDefault(tenantId, "Prata", 500, "1.10", "#C0C0C0", 1,
                        List.of("10% bonus em pontos", "Frete reduzido")),
                buildDefault(tenantId, "Ouro", 2000, "1.25", "#FFD700", 2,
                        List.of("25% bonus em pontos", "Frete gratis", "Promocoes exclusivas")),
                buildDefault(tenantId, "Platina", 5000, "1.50", "#E5E4E2", 3,
                        List.of("50% bonus em pontos", "Frete gratis", "Brindes mensais",
                                "Atendimento prioritario"))
        );
        loyaltyTierRepository.saveAll(defaults);
        log.info("Tiers padrao criados pro tenant {}: {} tiers", tenantId, defaults.size());
        return findAll(tenantId);
    }

    /**
     * Tier ativo de um customer = tier com maior {@code minPoints} <= {@code customer.loyaltyPoints}.
     * Vazio se o tenant nao tem tiers configurados.
     */
    public Optional<LoyaltyTierResponse> findMyTier(UUID tenantId, UUID customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente nao encontrado"));
        if (!tenantId.equals(customer.getTenantId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }

        int points = customer.getLoyaltyPoints();
        return loyaltyTierRepository.findByTenantIdOrderBySortOrderAscMinPointsAsc(tenantId).stream()
                .filter(t -> t.getMinPoints() <= points)
                .reduce((a, b) -> b.getMinPoints() >= a.getMinPoints() ? b : a)
                .map(this::toResponse);
    }

    // -------------------------------------------------------------------------

    private LoyaltyTier loadOrThrow(UUID id, UUID tenantId) {
        LoyaltyTier tier = loyaltyTierRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tier nao encontrado"));
        if (!tenantId.equals(tier.getTenantId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }
        return tier;
    }

    private LoyaltyTier buildDefault(UUID tenantId, String name, int min, String multiplier,
                                     String color, int order, List<String> benefits) {
        LoyaltyTier tier = new LoyaltyTier();
        tier.setTenantId(tenantId);
        tier.setName(name);
        tier.setMinPoints(min);
        tier.setMultiplier(new BigDecimal(multiplier));
        tier.setColor(color);
        tier.setIcon(order >= 3 ? "crown" : "medal");
        tier.setSortOrder(order);
        tier.setBenefits(serializeBenefits(benefits));
        return tier;
    }

    private void applyFromRequest(LoyaltyTier tier, LoyaltyTierRequest request) {
        tier.setName(request.getName());
        tier.setMinPoints(Math.max(0, request.getMinPoints()));
        tier.setMultiplier(request.getMultiplier() != null ? request.getMultiplier() : BigDecimal.ONE);
        tier.setBenefits(serializeBenefits(request.getBenefits()));
        tier.setIcon(request.getIcon() != null && !request.getIcon().isBlank() ? request.getIcon() : "medal");
        tier.setColor(request.getColor() != null && !request.getColor().isBlank() ? request.getColor() : "#CD7F32");
        tier.setSortOrder(request.getSortOrder());
    }

    private LoyaltyTierResponse toResponse(LoyaltyTier tier) {
        return LoyaltyTierResponse.builder()
                .id(tier.getId().toString())
                .name(tier.getName())
                .minPoints(tier.getMinPoints())
                .multiplier(tier.getMultiplier())
                .benefits(deserializeBenefits(tier.getBenefits()))
                .icon(tier.getIcon())
                .color(tier.getColor())
                .sortOrder(tier.getSortOrder())
                .build();
    }

    private String serializeBenefits(List<String> benefits) {
        if (benefits == null || benefits.isEmpty()) {
            return "[]";
        }
        try {
            return MAPPER.writeValueAsString(benefits);
        } catch (JsonProcessingException ex) {
            log.warn("Falha ao serializar benefits, usando lista vazia: {}", ex.getMessage());
            return "[]";
        }
    }

    private List<String> deserializeBenefits(String json) {
        if (json == null || json.isBlank()) {
            return new ArrayList<>();
        }
        try {
            return MAPPER.readValue(json, new TypeReference<List<String>>() {});
        } catch (JsonProcessingException ex) {
            log.warn("Falha ao deserializar benefits — retornando vazio: {}", ex.getMessage());
            return new ArrayList<>();
        }
    }
}
