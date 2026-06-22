package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.*;
import br.com.menufacil.service.LoyaltyService;
import br.com.menufacil.service.LoyaltyTierService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Tag(name = "Fidelidade", description = "Gerenciamento de programa de fidelidade")
@RestController
@RequestMapping("/loyalty")
@RequiredArgsConstructor
public class LoyaltyController {

    private final LoyaltyService loyaltyService;
    private final LoyaltyTierService loyaltyTierService;

    // ---- Rewards CRUD ----

    @Operation(summary = "Listar todas as recompensas do tenant")
    @RequirePermissions("loyalty:read")
    @GetMapping("/rewards")
    public ResponseEntity<List<LoyaltyRewardResponse>> listRewards() {
        return ResponseEntity.ok(loyaltyService.findAllRewardsByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar recompensas ativas do tenant")
    @RequirePermissions("loyalty:read")
    @GetMapping("/rewards/active")
    public ResponseEntity<List<LoyaltyRewardResponse>> listActiveRewards() {
        return ResponseEntity.ok(loyaltyService.findActiveRewardsByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar TODAS as recompensas (admin) — inclui inativas")
    @RequirePermissions("loyalty:read")
    @GetMapping("/rewards/all")
    public ResponseEntity<List<LoyaltyRewardResponse>> listAllRewards() {
        return ResponseEntity.ok(loyaltyService.findAllRewardsByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar TODOS os resgates do tenant (admin)")
    @RequirePermissions("loyalty:read")
    @GetMapping("/redemptions")
    public ResponseEntity<List<LoyaltyRedemptionResponse>> listAllRedemptions() {
        return ResponseEntity.ok(loyaltyService.findAllRedemptionsByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar recompensa por ID")
    @RequirePermissions("loyalty:read")
    @GetMapping("/rewards/{id}")
    public ResponseEntity<LoyaltyRewardResponse> findRewardById(@PathVariable UUID id) {
        return ResponseEntity.ok(loyaltyService.findRewardById(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar recompensa")
    @RequirePermissions("loyalty:create")
    @PostMapping("/rewards")
    public ResponseEntity<LoyaltyRewardResponse> createReward(@Valid @RequestBody CreateLoyaltyRewardRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(loyaltyService.createReward(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar recompensa")
    @RequirePermissions("loyalty:update")
    @PutMapping("/rewards/{id}")
    public ResponseEntity<LoyaltyRewardResponse> updateReward(
            @PathVariable UUID id,
            @Valid @RequestBody CreateLoyaltyRewardRequest request) {
        return ResponseEntity.ok(loyaltyService.updateReward(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover recompensa")
    @RequirePermissions("loyalty:delete")
    @DeleteMapping("/rewards/{id}")
    public ResponseEntity<Void> deleteReward(@PathVariable UUID id) {
        loyaltyService.deleteReward(id, TenantContext.getRequiredTenantUUID());
        return ResponseEntity.noContent().build();
    }

    // ---- Redemptions ----

    @Operation(summary = "Resgatar recompensa (customer)")
    @PostMapping("/redeem")
    public ResponseEntity<LoyaltyRedemptionResponse> redeem(
            @Valid @RequestBody RedeemRewardRequest request) {
        UUID customerId = getCurrentCustomerId();
        UUID rewardId = UUID.fromString(request.getRewardId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(loyaltyService.redeemReward(customerId, rewardId, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Resgatar recompensa por path param (customer)")
    @PostMapping("/redeem/{rewardId}")
    public ResponseEntity<LoyaltyRedemptionResponse> redeemByPath(@PathVariable UUID rewardId) {
        UUID customerId = getCurrentCustomerId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(loyaltyService.redeemReward(customerId, rewardId, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar resgates do customer autenticado")
    @GetMapping("/my-redemptions")
    public ResponseEntity<List<LoyaltyRedemptionResponse>> myRedemptions() {
        UUID customerId = getCurrentCustomerId();
        return ResponseEntity.ok(loyaltyService.findRedemptionsByCustomer(customerId, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar resgates do customer autenticado (alias storefront)")
    @GetMapping("/redemptions/my")
    public ResponseEntity<List<LoyaltyRedemptionResponse>> myRedemptionsAlias() {
        UUID customerId = getCurrentCustomerId();
        return ResponseEntity.ok(loyaltyService.findRedemptionsByCustomer(customerId, TenantContext.getRequiredTenantUUID()));
    }

    // ---- Tiers ----

    @Operation(summary = "Listar tiers do programa de fidelidade (admin)")
    @RequirePermissions("loyalty:read")
    @GetMapping("/tiers")
    public ResponseEntity<List<LoyaltyTierResponse>> listTiers() {
        return ResponseEntity.ok(loyaltyTierService.findAll(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar tiers — endpoint publico (storefront)")
    @GetMapping("/tiers/public")
    public ResponseEntity<List<LoyaltyTierResponse>> listTiersPublic() {
        return ResponseEntity.ok(loyaltyTierService.findAll(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar tier")
    @RequirePermissions("loyalty:create")
    @PostMapping("/tiers")
    public ResponseEntity<LoyaltyTierResponse> createTier(@Valid @RequestBody LoyaltyTierRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(loyaltyTierService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar tier")
    @RequirePermissions("loyalty:update")
    @PutMapping("/tiers/{id}")
    public ResponseEntity<LoyaltyTierResponse> updateTier(
            @PathVariable UUID id,
            @Valid @RequestBody LoyaltyTierRequest request) {
        return ResponseEntity.ok(loyaltyTierService.update(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover tier")
    @RequirePermissions("loyalty:delete")
    @DeleteMapping("/tiers/{id}")
    public ResponseEntity<Void> deleteTier(@PathVariable UUID id) {
        loyaltyTierService.delete(id, TenantContext.getRequiredTenantUUID());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Seed tiers padrao (Bronze/Prata/Ouro/Platina) — idempotente")
    @RequirePermissions("loyalty:create")
    @PostMapping("/tiers/seed")
    public ResponseEntity<List<LoyaltyTierResponse>> seedTiers() {
        return ResponseEntity.ok(loyaltyTierService.seedDefaults(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Tier ativo do customer autenticado")
    @GetMapping("/my-tier")
    public ResponseEntity<LoyaltyTierResponse> myTier() {
        UUID customerId = getCurrentCustomerId();
        return loyaltyTierService.findMyTier(TenantContext.getRequiredTenantUUID(), customerId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /**
     * Extrai o customerId do JWT atual via {@link SecurityContextHelper}.
     * Dispara 401 quando o token nao carrega o claim — o storefront sempre emite
     * o JWT de customer pelos endpoints {@code /auth/customer/login} e
     * {@code /auth/customer/register}.
     */
    private UUID getCurrentCustomerId() {
        return SecurityContextHelper.getCurrentCustomerId()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Cliente não autenticado"));
    }
}
