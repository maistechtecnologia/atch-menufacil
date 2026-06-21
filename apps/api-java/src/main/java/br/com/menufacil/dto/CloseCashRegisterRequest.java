package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CloseCashRegisterRequest {

    @NotNull(message = "closing_balance e obrigatorio")
    @PositiveOrZero(message = "closing_balance nao pode ser negativo")
    @JsonProperty("closing_balance")
    @JsonAlias("closingBalance")
    private BigDecimal closingBalance;

    private String notes;
}
