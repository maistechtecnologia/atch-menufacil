package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

/**
 * Conta consolidada de uma sessao de mesa.
 * Inclui taxa de servico opcional (10%) — frontend decide se exibe/cobra.
 */
@Data
@Builder
public class SessionBillResponse {
    private String sessionId;
    private String tableId;
    private BigDecimal subtotal;
    private BigDecimal serviceCharge;
    private BigDecimal total;
    private int itemCount;
    private int orderCount;
}
