package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.CreateCustomerRequest;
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

    // ---- Self-routes do customer autenticado (storefront) ----

    @Operation(summary = "Remover endereco do customer autenticado")
    @DeleteMapping("/me/addresses/{addressId}")
    public ResponseEntity<Void> removeMyAddress(@PathVariable UUID addressId) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = SecurityContextHelper.getCurrentCustomerId()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Cliente nao autenticado"));
        customerService.removeAddress(addressId, customerId, tenantId);
        return ResponseEntity.noContent().build();
    }
}
