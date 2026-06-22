package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CloseCashRegisterRequest {

    @NotNull(message = "closingBalance e obrigatorio")
    @PositiveOrZero(message = "closingBalance nao pode ser negativo")
    private BigDecimal closingBalance;

    private String notes;
}
