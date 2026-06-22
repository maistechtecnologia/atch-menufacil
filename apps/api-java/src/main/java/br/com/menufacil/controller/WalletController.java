package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.WalletCreditRequest;
import br.com.menufacil.dto.WalletResponse;
import br.com.menufacil.dto.WalletTransactionResponse;
import br.com.menufacil.service.WalletService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Slf4j
@Tag(name = "Carteira", description = "Gerenciamento de carteira digital")
@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;

    @Operation(summary = "Consultar saldo: customer autenticado (sem param) ou admin (com ?customerId=)")
    @GetMapping("/balance")
    public ResponseEntity<WalletResponse> getBalance(
            @RequestParam(required = false) UUID customerId) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        // Customer self-service: sem customerId no query param
        if (customerId == null) {
            UUID selfId = getCurrentCustomerId();
            return ResponseEntity.ok(walletService.getBalance(selfId, tenantId));
        }
        // Admin path: requer permissao verificada inline
        requireAdminPermission();
        return ResponseEntity.ok(walletService.getBalance(customerId, tenantId));
    }

    @Operation(summary = "Listar transacoes: customer autenticado (sem param) ou admin (com ?customerId=)")
    @GetMapping("/transactions")
    public ResponseEntity<List<WalletTransactionResponse>> getTransactions(
            @RequestParam(required = false) UUID customerId) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        if (customerId == null) {
            UUID selfId = getCurrentCustomerId();
            return ResponseEntity.ok(walletService.getTransactions(selfId, tenantId));
        }
        requireAdminPermission();
        return ResponseEntity.ok(walletService.getTransactions(customerId, tenantId));
    }

    @Operation(summary = "Adicionar crédito à carteira (admin)")
    @RequirePermissions("loyalty:update")
    @PostMapping("/admin/credit")
    public ResponseEntity<WalletResponse> addCredit(
            @Valid @RequestBody WalletCreditRequest request) {
        UUID customerId = UUID.fromString(request.getCustomerId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(walletService.addCredit(customerId, TenantContext.getRequiredTenantUUID(),
                        request.getAmount(), request.getDescription()));
    }

    @Operation(summary = "Consultar saldo da minha carteira (cliente) — alias")
    @GetMapping("/my-balance")
    public ResponseEntity<WalletResponse> getMyBalance() {
        UUID customerId = getCurrentCustomerId();
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(walletService.getBalance(customerId, tenantId));
    }

    @Operation(summary = "Listar minhas transações da carteira (cliente) — alias")
    @GetMapping("/my-transactions")
    public ResponseEntity<List<WalletTransactionResponse>> getMyTransactions() {
        UUID customerId = getCurrentCustomerId();
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(walletService.getTransactions(customerId, tenantId));
    }

    /**
     * Verifica se o chamador tem role de admin/staff (nao e customer).
     * Usado nos endpoints mistos onde o param customerId indica chamada admin.
     */
    private void requireAdminPermission() {
        org.springframework.security.core.Authentication auth =
                org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities().stream()
                .noneMatch(a -> a.getAuthority().equals("ROLE_ADMIN")
                        || a.getAuthority().equals("ROLE_SUPER_ADMIN")
                        || a.getAuthority().equals("ROLE_MANAGER"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado");
        }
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
