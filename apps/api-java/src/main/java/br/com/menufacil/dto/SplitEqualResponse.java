package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

/**
 * Resultado do calculo de divisao igualitaria.
 * NAO persistido — apenas calculo informativo.
 */
@Data
@Builder
public class SplitEqualResponse {
    private BigDecimal perPerson;
    private BigDecimal total;
    private int people;
}
