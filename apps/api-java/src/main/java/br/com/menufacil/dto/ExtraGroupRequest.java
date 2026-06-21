package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Payload de criacao/atualizacao de {@link br.com.menufacil.domain.models.ExtraGroup}.
 * Frontend manda em snake_case (min_select, max_select, is_required) — JsonProperty
 * mapeia pra campos camelCase aqui. JsonAlias aceita ambos formatos por compat.
 */
@Data
public class ExtraGroupRequest {

    @NotBlank(message = "Nome do grupo e obrigatorio")
    private String name;

    @JsonProperty("min_select")
    @JsonAlias("minSelect")
    private int minSelect = 0;

    @JsonProperty("max_select")
    @JsonAlias("maxSelect")
    private int maxSelect = 1;

    @JsonProperty("is_required")
    @JsonAlias({"isRequired", "required"})
    private boolean required = false;

    @Valid
    private List<ExtraItem> extras = new ArrayList<>();

    @Data
    public static class ExtraItem {
        @NotBlank(message = "Nome do extra e obrigatorio")
        private String name;
        private BigDecimal price = BigDecimal.ZERO;
    }
}
