package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.CreateProductRequest;
import br.com.menufacil.dto.ProductResponse;
import br.com.menufacil.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Produtos", description = "Gerenciamento de produtos")
@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @Operation(summary = "Listar produtos ativos do tenant (público)")
    @GetMapping
    public ResponseEntity<List<ProductResponse>> listActive() {
        return ResponseEntity.ok(productService.findActiveByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Listar todos os produtos do tenant (admin)")
    @RequirePermissions("product:read")
    @GetMapping("/all")
    public ResponseEntity<List<ProductResponse>> listAll() {
        return ResponseEntity.ok(productService.findAllByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar produto por ID")
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.findById(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar produto (admin)")
    @RequirePermissions("product:create")
    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar produto (admin)")
    @RequirePermissions("product:update")
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.ok(productService.update(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover produto (admin)")
    @RequirePermissions("product:delete")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        productService.delete(id, TenantContext.getRequiredTenantUUID());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Operacoes em massa de produtos (activate/deactivate/price/delete)")
    @RequirePermissions("product:update")
    @PutMapping("/bulk")
    public ResponseEntity<java.util.Map<String, Object>> bulkAction(
            @RequestBody java.util.Map<String, Object> body) {
        int affected = productService.bulkAction(TenantContext.getRequiredTenantUUID(), body);
        return ResponseEntity.ok(java.util.Map.of("affected", affected));
    }

    @Operation(summary = "Reordenar produtos no menu (drag-and-drop)")
    @RequirePermissions("product:update")
    @PutMapping("/reorder")
    public ResponseEntity<Void> reorder(@RequestBody java.util.Map<String, Object> body) {
        productService.reorder(TenantContext.getRequiredTenantUUID(), body);
        return ResponseEntity.noContent().build();
    }
}
