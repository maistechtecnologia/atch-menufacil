package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.AssignDeliveryPersonRequest;
import br.com.menufacil.dto.CancelOrderRequest;
import br.com.menufacil.dto.CashRegisterResponse;
import br.com.menufacil.dto.CloseCashRegisterRequest;
import br.com.menufacil.dto.CreateOrderRequest;
import br.com.menufacil.dto.OpenCashRegisterRequest;
import br.com.menufacil.dto.OrderResponse;
import br.com.menufacil.dto.UpdateOrderStatusRequest;
import br.com.menufacil.dto.OrderPerformanceStatsResponse;
import br.com.menufacil.service.CashRegisterService;
import br.com.menufacil.service.OrderService;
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

@Tag(name = "Pedidos", description = "Gerenciamento de pedidos")
@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final CashRegisterService cashRegisterService;

    @Operation(summary = "Listar pedidos do tenant (admin)")
    @RequirePermissions("order:read")
    @GetMapping
    public ResponseEntity<List<OrderResponse>> list() {
        return ResponseEntity.ok(orderService.findByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar pedido por ID")
    @RequirePermissions("order:read")
    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.findById(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar pedido (público/customer)")
    @PostMapping
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar status do pedido (admin)")
    @RequirePermissions("order:update")
    @PutMapping("/{id}/status")
    public ResponseEntity<OrderResponse> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        return ResponseEntity.ok(orderService.updateStatus(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Obter estatísticas de performance dos pedidos (tempos médios, ranking)")
    @RequirePermissions("order:read")
    @GetMapping("/stats/performance")
    public ResponseEntity<OrderPerformanceStatsResponse> getPerformanceStats(
            @RequestParam(name = "days", defaultValue = "7") int days) {
        return ResponseEntity.ok(orderService.getPerformanceStats(TenantContext.getRequiredTenantUUID(), days));
    }

    // ---- Endpoints adicionais (admin + customer self) ----

    @Operation(summary = "Pedidos do customer autenticado (storefront)")
    @GetMapping("/my")
    public ResponseEntity<List<OrderResponse>> myOrders() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = SecurityContextHelper.getCurrentCustomerId()
                .orElseThrow(() -> new ResponseStatusException(
                        org.springframework.http.HttpStatus.UNAUTHORIZED, "Cliente nao autenticado"));
        return ResponseEntity.ok(orderService.findByCustomer(tenantId, customerId));
    }

    @Operation(summary = "Criar pedido manualmente pelo admin (PDV)")
    @RequirePermissions("order:create")
    @PostMapping("/admin")
    public ResponseEntity<OrderResponse> createAdminOrder(@Valid @RequestBody CreateOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Cancelar pedido proprio (customer)")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<OrderResponse> cancelMyOrder(
            @PathVariable UUID id,
            @RequestBody(required = false) CancelOrderRequest request) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID customerId = SecurityContextHelper.getCurrentCustomerId()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Cliente nao autenticado"));
        return ResponseEntity.ok(orderService.cancelByCustomer(id, tenantId, customerId, request));
    }

    @Operation(summary = "Atribuir entregador ao pedido (admin)")
    @RequirePermissions("order:update")
    @PutMapping("/{id}/delivery-person")
    public ResponseEntity<OrderResponse> assignDeliveryPerson(
            @PathVariable UUID id,
            @Valid @RequestBody AssignDeliveryPersonRequest request) {
        return ResponseEntity.ok(orderService.assignDeliveryPerson(
                id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar status em massa")
    @RequirePermissions("order:update")
    @PutMapping("/bulk-status")
    public ResponseEntity<br.com.menufacil.dto.BulkOrderStatusResponse> bulkUpdateStatus(
            @Valid @RequestBody br.com.menufacil.dto.BulkOrderStatusRequest request) {
        return ResponseEntity.ok(orderService.bulkUpdateStatus(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Dados agregados pro dashboard de pedidos (Reports.tsx)")
    @RequirePermissions("order:read")
    @GetMapping("/stats/dashboard")
    public ResponseEntity<java.util.Map<String, Object>> getDashboardData(
            @RequestParam String since,
            @RequestParam String until,
            @RequestParam(required = false) String status,
            @RequestParam(name = "payment_method", required = false) String paymentMethod,
            @RequestParam(name = "delivery_person_id", required = false) String deliveryPersonId) {
        java.time.LocalDateTime from = parseFlexibleDateTime(since, true);
        java.time.LocalDateTime to = parseFlexibleDateTime(until, false);
        return ResponseEntity.ok(orderService.getDashboardData(
                TenantContext.getRequiredTenantUUID(), from, to));
    }

    /**
     * Aceita {@code YYYY-MM-DD} (assume 00:00:00 quando start, 23:59:59 quando end)
     * ou {@code YYYY-MM-DDTHH:MM:SS} (formato ISO completo).
     */
    private static java.time.LocalDateTime parseFlexibleDateTime(String value, boolean startOfDay) {
        if (value == null || value.isBlank()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Data e obrigatoria");
        }
        try {
            // ISO datetime completo
            return java.time.LocalDateTime.parse(value);
        } catch (java.time.format.DateTimeParseException ignored) {
            // Fallback: date-only -> start/end of day
            java.time.LocalDate date = java.time.LocalDate.parse(value);
            return startOfDay ? date.atStartOfDay() : date.atTime(23, 59, 59);
        }
    }

    @Operation(summary = "Stats avancados pro Dashboard admin (range em dias)")
    @RequirePermissions("order:read")
    @GetMapping("/stats/advanced")
    public ResponseEntity<java.util.Map<String, Object>> getAdvancedStats(
            @RequestParam(required = false, defaultValue = "7") String range) {
        return ResponseEntity.ok(orderService.getAdvancedStats(
                TenantContext.getRequiredTenantUUID(), range));
    }

    // ---- Cash Register (PDV) ----

    @Operation(summary = "Caixa aberto atual")
    @RequirePermissions("order:read")
    @GetMapping("/cash-register/current")
    public ResponseEntity<CashRegisterResponse> currentCashRegister() {
        return cashRegisterService.findCurrent()
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @Operation(summary = "Abrir caixa")
    @RequirePermissions("order:update")
    @PostMapping("/cash-register/open")
    public ResponseEntity<CashRegisterResponse> openCashRegister(
            @Valid @RequestBody OpenCashRegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cashRegisterService.open(request));
    }

    @Operation(summary = "Fechar caixa")
    @RequirePermissions("order:update")
    @PostMapping("/cash-register/close")
    public ResponseEntity<CashRegisterResponse> closeCashRegister(
            @Valid @RequestBody CloseCashRegisterRequest request) {
        return ResponseEntity.ok(cashRegisterService.close(request));
    }

    @Operation(summary = "Historico de turnos de caixa")
    @RequirePermissions("order:read")
    @GetMapping("/cash-register/history")
    public ResponseEntity<List<CashRegisterResponse>> cashRegisterHistory() {
        return ResponseEntity.ok(cashRegisterService.findHistory());
    }
}
