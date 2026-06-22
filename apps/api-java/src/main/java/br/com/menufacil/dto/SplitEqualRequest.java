package br.com.menufacil.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * Pedido de divisao igualitaria da conta entre N pessoas.
 */
@Data
public class SplitEqualRequest {

    @NotNull(message = "Numero de pessoas e obrigatorio")
    @Min(value = 1, message = "Numero de pessoas deve ser maior ou igual a 1")
    private Integer people;
}
