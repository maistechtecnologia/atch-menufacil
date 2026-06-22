package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class OpenCashRegisterRequest {

    @NotNull(message = "openingBalance e obrigatorio")
    @PositiveOrZero(message = "openingBalance nao pode ser negativo")
    private BigDecimal openingBalance;
}
