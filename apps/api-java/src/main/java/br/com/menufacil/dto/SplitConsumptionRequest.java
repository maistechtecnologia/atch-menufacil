package br.com.menufacil.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
public class SplitConsumptionRequest {

    @Valid
    @NotEmpty(message = "Pelo menos uma atribuicao e obrigatoria")
    private List<Assignment> assignments = new ArrayList<>();

    @Data
    public static class Assignment {

        @NotNull(message = "Label da pessoa e obrigatorio")
        private String personLabel;

        @NotNull(message = "Lista de itens e obrigatoria")
        private List<UUID> orderItemIds = new ArrayList<>();
    }
}
