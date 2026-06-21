package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.*;
import br.com.menufacil.service.InventoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Estoque", description = "Gerenciamento de estoque e movimentações")
@RestController
@RequestMapping("/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    // ---- Items CRUD ----

    @Operation(summary = "Listar todos os itens de estoque do tenant")
    @RequirePermissions("product:read")
    @GetMapping("/items")
    public ResponseEntity<List<InventoryItemResponse>> listAll() {
        return ResponseEntity.ok(inventoryService.findAllByTenant(TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Buscar item de estoque por ID")
    @RequirePermissions("product:read")
    @GetMapping("/items/{id}")
    public ResponseEntity<InventoryItemResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(inventoryService.findById(id, TenantContext.getRequiredTenantUUID()));
    }

    @Operation(summary = "Criar item de estoque")
    @RequirePermissions("product:update")
    @PostMapping("/items")
    public ResponseEntity<InventoryItemResponse> create(@Valid @RequestBody CreateInventoryItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(inventoryService.create(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Atualizar item de estoque")
    @RequirePermissions("product:update")
    @PutMapping("/items/{id}")
    public ResponseEntity<InventoryItemResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody CreateInventoryItemRequest request) {
        return ResponseEntity.ok(inventoryService.update(id, TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover item de estoque")
    @RequirePermissions("product:update")
    @DeleteMapping("/items/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        inventoryService.delete(id, TenantContext.getRequiredTenantUUID());
        return ResponseEntity.noContent().build();
    }

    // ---- Low Stock ----

    @Operation(summary = "Listar itens com estoque baixo")
    @RequirePermissions("product:read")
    @GetMapping("/items/low-stock")
    public ResponseEntity<List<InventoryItemResponse>> lowStock() {
        return ResponseEntity.ok(inventoryService.getLowStockItems(TenantContext.getRequiredTenantUUID()));
    }

    // ---- Movements ----

    @Operation(summary = "Registrar movimentação de estoque")
    @RequirePermissions("product:update")
    @PostMapping("/movements")
    public ResponseEntity<StockMovementResponse> createMovement(@Valid @RequestBody CreateStockMovementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(inventoryService.createMovement(TenantContext.getRequiredTenantUUID(), request));
    }

    // ---- Reorder suggestions ----

    @Operation(summary = "Sugestoes de reabastecimento (itens com estoque <= minimo)")
    @RequirePermissions("product:read")
    @GetMapping("/items/reorder-suggestions")
    public ResponseEntity<List<java.util.Map<String, Object>>> getReorderSuggestions() {
        return ResponseEntity.ok(inventoryService.getReorderSuggestions(TenantContext.getRequiredTenantUUID()));
    }

    // ---- Recipes (insumos por produto) ----

    @Operation(summary = "Listar receita de um produto (insumos consumidos)")
    @RequirePermissions("product:read")
    @GetMapping("/recipes/{productId}")
    public ResponseEntity<List<ProductRecipeResponse>> getProductRecipes(@PathVariable UUID productId) {
        return ResponseEntity.ok(inventoryService.findRecipesByProduct(
                TenantContext.getRequiredTenantUUID(), productId));
    }

    @Operation(summary = "Definir/atualizar entrada na receita")
    @RequirePermissions("product:update")
    @PostMapping("/recipes")
    public ResponseEntity<ProductRecipeResponse> setRecipe(@Valid @RequestBody ProductRecipeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                inventoryService.setProductRecipe(TenantContext.getRequiredTenantUUID(), request));
    }

    @Operation(summary = "Remover entrada da receita")
    @RequirePermissions("product:update")
    @DeleteMapping("/recipes/{id}")
    public ResponseEntity<Void> deleteRecipe(@PathVariable UUID id) {
        inventoryService.deleteRecipe(TenantContext.getRequiredTenantUUID(), id);
        return ResponseEntity.noContent().build();
    }
}
