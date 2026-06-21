package br.com.menufacil.controller;

import br.com.menufacil.dto.PlanResponse;
import br.com.menufacil.service.PlanService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Endpoint publico de planos — usado pela tela de signup do tenant
 * antes do login. Liberado em {@code SecurityConfig.PUBLIC_ROUTES}
 * com path {@code /plans/public}.
 */
@Tag(name = "Planos Públicos", description = "Listagem pública de planos (signup)")
@RestController
@RequestMapping("/plans")
@RequiredArgsConstructor
public class PublicPlanController {

    private final PlanService planService;

    @Operation(summary = "Listar planos publicos disponiveis pra signup")
    @GetMapping("/public")
    public ResponseEntity<List<PlanResponse>> listPublic() {
        return ResponseEntity.ok(planService.findAll());
    }
}
