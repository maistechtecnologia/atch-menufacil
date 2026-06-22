package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.CreateCustomerRequest;
import br.com.menufacil.dto.CustomerAddressRequest;
import br.com.menufacil.dto.CustomerAddressResponse;
import br.com.menufacil.dto.CustomerResponse;
import br.com.menufacil.service.CustomerService;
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

@Tag(name = "Clientes", description = "Gerenciamento de clientes")
@RestController
@RequestMapping("/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    // ---- Self-routes do customer autenticado (storefront) ----
    // IMPORTANTE: /me e /me/* devem ser declarados ANTES de /{id} para que o
    // Spring nao interprete a string "me" como UUID e jogue 500.

    @Operation(summary = "Perfil do customer autenticado")
    @GetMapping("/me")
    public ResponseEntity<CustomerResponse> getMyProfile() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = requireCurrentCustomerId();
        return ResponseEntity.ok(customerService.getMyProfile(customerId, tenantId));
    }

    @Operation(summary = "Atualizar perfil do customer autenticado")
    @PutMapping("/me")
    public ResponseEntity<CustomerResponse> updateMyProfile(
            @Valid @RequestBody CreateCustomerRequest request) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = requireCurrentCustomerId();
        return ResponseEntity.ok(customerService.updateMyProfile(customerId, tenantId, request));
    }

    @Operation(summary = "Listar enderecos do customer autenticado")
    @GetMapping("/me/addresses")
    public ResponseEntity<List<CustomerAddressResponse>> getMyAddresses() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = requireCurrentCustomerId();
        return ResponseEntity.ok(customerService.getMyAddresses(customerId, tenantId));
    }

    @Operation(summary = "Adicionar endereco ao customer autenticado")
    @PostMapping("/me/addresses")
    public ResponseEntity<CustomerAddressResponse> addMyAddress(
            @Valid @RequestBody CustomerAddressRequest request) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = requireCurrentCustomerId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(customerService.addMyAddress(customerId, tenantId, request));
    }

    @Operation(summary = "Remover endereco do customer autenticado")
    @DeleteMapping("/me/addresses/{addressId}")
    public ResponseEntity<Void> removeMyAddress(@PathVariable UUID addressId) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = requireCurrentCustomerId();
        customerService.removeAddress(addressId, customerId, tenantId);
        return ResponseEntity.noContent().build();
    }

    // ---- Admin routes ----

    @Operation(summary = "Listar todos os clientes do tenant")
    @RequirePermissions("customer:read")
    @GetMapping
    public ResponseEntity<List<CustomerResponse>> listAll() {
        return ResponseEntity.ok(customerService.findAllByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar cliente por ID")
    @RequirePermissions("customer:read")
    @GetMapping("/{id}")
    public ResponseEntity<CustomerResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(customerService.findById(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar cliente")
    @RequirePermissions("customer:create")
    @PostMapping
    public ResponseEntity<CustomerResponse> create(@Valid @RequestBody CreateCustomerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(customerService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar cliente")
    @RequirePermissions("customer:update")
    @PutMapping("/{id}")
    public ResponseEntity<CustomerResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody CreateCustomerRequest request) {
        return ResponseEntity.ok(customerService.update(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover cliente")
    @RequirePermissions("customer:delete")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        customerService.delete(id, TenantContext.getRequiredTenantUUID());
        return ResponseEntity.noContent().build();
    }

    private UUID requireCurrentCustomerId() {
        return SecurityContextHelper.getCurrentCustomerId()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Cliente nao autenticado"));
    }
}
