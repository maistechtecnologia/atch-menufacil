package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

/**
 * Resultado da divisao por consumo para uma pessoa.
 * NAO persistido — apenas calculo informativo.
 */
@Data
@Builder
public class SplitConsumptionResponse {
    private String personLabel;
    private BigDecimal subtotal;
}
