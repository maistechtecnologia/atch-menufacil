package br.com.menufacil.controller;

import br.com.menufacil.dto.TenantPublicResponse;
import br.com.menufacil.dto.UpdateTenantRequest;
import br.com.menufacil.service.TenantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@Tag(name = "Tenant", description = "Dados do estabelecimento")
@RestController
@RequestMapping("/tenants")
@RequiredArgsConstructor
public class TenantController {

    private final TenantService tenantService;

    @Operation(summary = "Buscar tenant por slug (público)")
    @GetMapping("/slug/{slug}")
    public ResponseEntity<TenantPublicResponse> findBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(tenantService.findBySlug(slug));
    }

    @Operation(summary = "Buscar tenant por id (admin)")
    @GetMapping("/{id}")
    public ResponseEntity<TenantPublicResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(tenantService.findPublicById(id));
    }

    @Operation(summary = "Atualizar configurações do tenant (admin)")
    @PutMapping("/{id}")
    public ResponseEntity<TenantPublicResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTenantRequest request) {
        return ResponseEntity.ok(tenantService.update(id, request));
    }
}
