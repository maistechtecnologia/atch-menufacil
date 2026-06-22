package br.com.menufacil.dto;

import lombok.Data;

/**
 * Payload de cancelamento de pedido pelo customer.
 * O campo {@code reason} e opcional — quando informado, e persistido em notes
 * e usado na mensagem de notificacao via WhatsApp.
 */
@Data
public class CancelOrderRequest {

    /** Motivo opcional do cancelamento. */
    private String reason;
}
