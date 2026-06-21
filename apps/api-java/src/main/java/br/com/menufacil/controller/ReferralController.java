package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.ApplyReferralRequest;
import br.com.menufacil.dto.ApplyReferralResponse;
import br.com.menufacil.dto.ReferralCodeResponse;
import br.com.menufacil.dto.ReferralResponse;
import br.com.menufacil.dto.ReferralStatsResponse;
import br.com.menufacil.service.ReferralService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Tag(name = "Indicações", description = "Programa de indicação de clientes (referral)")
@RestController
@RequestMapping("/referrals")
@RequiredArgsConstructor
public class ReferralController {

    private final ReferralService referralService;

    @Operation(summary = "Obter meu código de indicação (cliente)")
    @GetMapping("/my-code")
    public ResponseEntity<ReferralCodeResponse> getMyCode() {
        UUID customerId = getCurrentCustomerId();
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(referralService.getMyCode(customerId, tenantId));
    }

    @Operation(summary = "Listar minhas indicações (cliente)")
    @GetMapping("/my-referrals")
    public ResponseEntity<List<ReferralResponse>> getMyReferrals() {
        UUID customerId = getCurrentCustomerId();
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(referralService.getMyReferrals(customerId, tenantId));
    }

    @Operation(summary = "Aplicar código de indicação (cliente)")
    @PostMapping("/apply")
    public ResponseEntity<ApplyReferralResponse> applyReferral(
            @Valid @RequestBody ApplyReferralRequest request) {
        UUID customerId = getCurrentCustomerId();
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(referralService.applyReferral(customerId, request.getCode(), tenantId));
    }

    @Operation(summary = "Estatísticas de indicações do tenant (admin)")
    @RequirePermissions("loyalty:read")
    @GetMapping("/stats")
    public ResponseEntity<ReferralStatsResponse> getStats() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(referralService.getStats(tenantId));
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
