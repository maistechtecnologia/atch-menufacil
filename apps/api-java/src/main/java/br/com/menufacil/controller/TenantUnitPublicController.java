package br.com.menufacil.controller;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.domain.models.Tenant;
import br.com.menufacil.dto.TenantUnitResponse;
import br.com.menufacil.repository.TenantRepository;
import br.com.menufacil.service.TenantUnitService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Tag(name = "Unidades (Público)", description = "Listagem pública de unidades ativas do tenant")
@RestController
@RequestMapping("/public/units")
@RequiredArgsConstructor
public class TenantUnitPublicController {

    private final TenantUnitService tenantUnitService;
    private final TenantRepository tenantRepository;

    @Operation(summary = "Listar unidades ativas do tenant atual (resolve via header X-Tenant-Slug)")
    @GetMapping
    public ResponseEntity<List<TenantUnitResponse>> findActive() {
        return ResponseEntity.ok(
                tenantUnitService.findActiveByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar unidades ativas do tenant identificado pelo slug no path")
    @GetMapping("/{tenantSlug}")
    public ResponseEntity<List<TenantUnitResponse>> findActiveBySlug(@PathVariable String tenantSlug) {
        Tenant tenant = tenantRepository.findBySlugAndActiveTrue(tenantSlug)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Estabelecimento nao encontrado"));
        return ResponseEntity.ok(tenantUnitService.findActiveByTenant(tenant.getId()));
    }
}
