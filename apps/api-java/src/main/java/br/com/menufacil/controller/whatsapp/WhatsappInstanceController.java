package br.com.menufacil.controller.whatsapp;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.ConnectInstanceRequest;
import br.com.menufacil.dto.WhatsappInstanceResponse;
import br.com.menufacil.service.whatsapp.WhatsappInstanceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "WhatsApp Instâncias", description = "Gerenciamento de instâncias do WhatsApp via Evolution API")
@RestController
@RequestMapping("/whatsapp/instance")
@RequiredArgsConstructor
public class WhatsappInstanceController {

    private final WhatsappInstanceService instanceService;

    @Operation(summary = "Listar instâncias do tenant")
    @GetMapping
    public ResponseEntity<List<WhatsappInstanceResponse>> list() {
        return ResponseEntity.ok(
                instanceService.listByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Conectar uma nova instância (gera QR Code)")
    @PostMapping("/connect")
    public ResponseEntity<WhatsappInstanceResponse> connect(
            @Valid @RequestBody ConnectInstanceRequest request) {
        return ResponseEntity.ok(
                instanceService.connect(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Desconectar uma instância existente")
    @PostMapping("/disconnect/{instanceName}")
    public ResponseEntity<WhatsappInstanceResponse> disconnect(@PathVariable String instanceName) {
        return ResponseEntity.ok(
                instanceService.disconnect(TenantContext.getRequiredTenantUUID(), instanceName));
    }

    @Operation(summary = "Consultar status atualizado de uma instância")
    @GetMapping("/status/{instanceName}")
    public ResponseEntity<WhatsappInstanceResponse> status(@PathVariable String instanceName) {
        return ResponseEntity.ok(
                instanceService.getStatus(TenantContext.getRequiredTenantUUID(), instanceName));
    }

    // -------------------------------------------------------------------------
    // No-param variantes — assumem tenant ↔ 1 instancia (caso comum).
    // Frontend admin usa essa forma; quando o tenant tem multiplas instancias,
    // usa as variantes com path param acima.
    // -------------------------------------------------------------------------

    @Operation(summary = "Desconectar a unica instancia do tenant")
    @PostMapping("/disconnect")
    public ResponseEntity<WhatsappInstanceResponse> disconnectFirst() {
        java.util.UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(instanceService.disconnect(tenantId, firstInstanceNameOrThrow(tenantId)));
    }

    @Operation(summary = "Status da unica instancia do tenant")
    @GetMapping("/status")
    public ResponseEntity<WhatsappInstanceResponse> statusFirst() {
        java.util.UUID tenantId = TenantContext.getRequiredTenantUUID();
        return ResponseEntity.ok(instanceService.getStatus(tenantId, firstInstanceNameOrThrow(tenantId)));
    }

    private String firstInstanceNameOrThrow(java.util.UUID tenantId) {
        List<WhatsappInstanceResponse> all = instanceService.listByTenant(tenantId);
        if (all.isEmpty()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.NOT_FOUND,
                    "Tenant ainda nao tem nenhuma instancia WhatsApp configurada");
        }
        return all.get(0).getInstanceName();
    }
}
