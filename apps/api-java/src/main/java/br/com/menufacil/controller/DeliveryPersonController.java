package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.CreateDeliveryPersonRequest;
import br.com.menufacil.dto.DeliveryPersonResponse;
import br.com.menufacil.service.DeliveryPersonService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Entregadores", description = "Gerenciamento de entregadores")
@RestController
@RequestMapping("/delivery-persons")
@RequiredArgsConstructor
public class DeliveryPersonController {

    private final DeliveryPersonService deliveryPersonService;

    @Operation(summary = "Listar todos os entregadores do tenant")
    @RequirePermissions("delivery:read")
    @GetMapping
    public ResponseEntity<List<DeliveryPersonResponse>> listAll() {
        return ResponseEntity.ok(deliveryPersonService.findAllByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar entregadores ativos do tenant")
    @RequirePermissions("delivery:read")
    @GetMapping("/active")
    public ResponseEntity<List<DeliveryPersonResponse>> listActive() {
        return ResponseEntity.ok(deliveryPersonService.findActiveByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar entregador por ID")
    @RequirePermissions("delivery:read")
    @GetMapping("/{id}")
    public ResponseEntity<DeliveryPersonResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(deliveryPersonService.findById(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar entregador")
    @RequirePermissions("delivery:create")
    @PostMapping
    public ResponseEntity<DeliveryPersonResponse> create(@Valid @RequestBody CreateDeliveryPersonRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(deliveryPersonService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar entregador")
    @RequirePermissions("delivery:update")
    @PutMapping("/{id}")
    public ResponseEntity<DeliveryPersonResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody CreateDeliveryPersonRequest request) {
        return ResponseEntity.ok(deliveryPersonService.update(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover entregador")
    @RequirePermissions("delivery:delete")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        deliveryPersonService.delete(id, TenantContext.getRequiredTenantUUID());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Atribuir entregador automaticamente ao pedido (admin)")
    @RequirePermissions("delivery:update")
    @PostMapping("/auto-assign/{orderId}")
    public ResponseEntity<java.util.Map<String, Object>> autoAssign(@PathVariable UUID orderId) {
        return ResponseEntity.ok(deliveryPersonService.autoAssignToOrder(
                orderId, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Placar dos entregadores (entregas, ranking) — stub")
    @RequirePermissions("delivery:read")
    @GetMapping("/scoreboard")
    public ResponseEntity<List<java.util.Map<String, Object>>> scoreboard(
            @RequestParam(required = false) String period) {
        // Stub: retorna lista de entregadores ativos com count=0.
        // Futuro: agregar via OrderRepository (count + avg delivery time por delivery_person_id).
        List<java.util.Map<String, Object>> rows = deliveryPersonService
                .findActiveByTenant(TenantContext.getRequiredTenantUUID()).stream()
                .map(dp -> {
                    java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
                    m.put("id", dp.getId());
                    m.put("name", dp.getName());
                    m.put("deliveries_count", 0);
                    m.put("avg_delivery_time_minutes", 0);
                    m.put("rating", 0.0);
                    return m;
                })
                .toList();
        return ResponseEntity.ok(rows);
    }
}
