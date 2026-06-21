package br.com.menufacil.controller;

import br.com.menufacil.config.security.RequirePermissions;
import br.com.menufacil.dto.ExtraGroupRequest;
import br.com.menufacil.dto.ExtraGroupResponse;
import br.com.menufacil.service.ExtraGroupService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Tag(name = "Grupos de Extras", description = "Adicionais/molhos/coberturas dos produtos")
@RestController
@RequestMapping("/extra-groups")
@RequiredArgsConstructor
public class ExtraGroupController {

    private final ExtraGroupService extraGroupService;

    @Operation(summary = "Listar grupos de extras")
    @RequirePermissions("product:read")
    @GetMapping
    public ResponseEntity<List<ExtraGroupResponse>> list() {
        return ResponseEntity.ok(extraGroupService.findAll());
    }

    @Operation(summary = "Buscar grupo de extras por ID")
    @RequirePermissions("product:read")
    @GetMapping("/{id}")
    public ResponseEntity<ExtraGroupResponse> findById(@PathVariable UUID id) {
        return ResponseEntity.ok(extraGroupService.findById(id));
    }

    @Operation(summary = "Criar grupo de extras")
    @RequirePermissions("product:create")
    @PostMapping
    public ResponseEntity<ExtraGroupResponse> create(@Valid @RequestBody ExtraGroupRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(extraGroupService.create(request));
    }

    @Operation(summary = "Atualizar grupo de extras (substitui lista de extras)")
    @RequirePermissions("product:update")
    @PutMapping("/{id}")
    public ResponseEntity<ExtraGroupResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody ExtraGroupRequest request) {
        return ResponseEntity.ok(extraGroupService.update(id, request));
    }

    @Operation(summary = "Remover grupo de extras")
    @RequirePermissions("product:delete")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        extraGroupService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
