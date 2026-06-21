package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class OpenCashRegisterRequest {

    @NotNull(message = "opening_balance e obrigatorio")
    @PositiveOrZero(message = "opening_balance nao pode ser negativo")
    @JsonProperty("opening_balance")
    @JsonAlias("openingBalance")
    private BigDecimal openingBalance;
}
