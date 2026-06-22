package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.SessionBillResponse;
import br.com.menufacil.dto.SplitConsumptionRequest;
import br.com.menufacil.dto.SplitConsumptionResponse;
import br.com.menufacil.dto.SplitEqualRequest;
import br.com.menufacil.dto.SplitEqualResponse;
import br.com.menufacil.dto.TableSessionResponse;
import br.com.menufacil.dto.TransferTableRequest;
import br.com.menufacil.service.RestaurantTableService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Sessões de Mesa", description = "Gerenciamento de sessões de mesa")
@RestController
@RequestMapping("/table-sessions")
@RequiredArgsConstructor
public class TableSessionController {

    private final RestaurantTableService tableService;

    @Operation(summary = "Listar sessões por mesa")
    @RequirePermissions("order:read")
    @GetMapping
    public ResponseEntity<List<TableSessionResponse>> listByTable(
            @RequestParam UUID tableId) {
        return ResponseEntity.ok(tableService.findSessionsByTable(tableId, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Fechar sessão de mesa")
    @RequirePermissions("order:update")
    @PostMapping("/{id}/close")
    public ResponseEntity<TableSessionResponse> closeSession(@PathVariable UUID id) {
        return ResponseEntity.ok(tableService.closeSession(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar sessão ativa de uma mesa", description = "Retorna a sessão atualmente aberta da mesa, ou 404 se não houver.")
    @RequirePermissions("order:read")
    @GetMapping("/active/{tableId}")
    public ResponseEntity<TableSessionResponse> findActiveByTable(@PathVariable UUID tableId) {
        return ResponseEntity.ok(tableService.findActiveSessionByTable(tableId, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Calcular conta da sessão", description = "Retorna subtotal, taxa de serviço (10%) e total dos pedidos não cancelados feitos durante a sessão.")
    @RequirePermissions("order:read")
    @GetMapping("/{id}/bill")
    public ResponseEntity<SessionBillResponse> getBill(@PathVariable UUID id) {
        return ResponseEntity.ok(tableService.calculateBill(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Dividir conta igualmente", description = "Calcula a divisão igualitária entre N pessoas. NÃO persiste.")
    @RequirePermissions("order:read")
    @PostMapping("/{id}/split-equal")
    public ResponseEntity<SplitEqualResponse> splitEqual(@PathVariable UUID id,
                                                          @Valid @RequestBody SplitEqualRequest request) {
        return ResponseEntity.ok(tableService.splitEqual(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Dividir conta por consumo", description = "Calcula o subtotal de cada pessoa a partir dos IDs de OrderItem atribuídos. NÃO persiste.")
    @RequirePermissions("order:read")
    @PostMapping("/{id}/split-consumption")
    public ResponseEntity<List<SplitConsumptionResponse>> splitConsumption(@PathVariable UUID id,
                                                                            @Valid @RequestBody SplitConsumptionRequest request) {
        return ResponseEntity.ok(tableService.splitByConsumption(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Transferir sessão para outra mesa", description = "Move a sessão aberta para outra mesa; ajusta status (origem -> available, destino -> occupied).")
    @RequirePermissions("order:update")
    @PostMapping("/{id}/transfer")
    public ResponseEntity<TableSessionResponse> transfer(@PathVariable UUID id,
                                                          @Valid @RequestBody TransferTableRequest request) {
        return ResponseEntity.ok(tableService.transferSession(id, TenantContext.getRequiredTenantUUID(), request));
    }
}
