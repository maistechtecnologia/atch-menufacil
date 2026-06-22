package br.com.menufacil.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/**
 * Pedido de atualizacao do status de uma mesa.
 * Status validos: AVAILABLE, OCCUPIED, RESERVED, CLEANING (case-insensitive,
 * persistido em lowercase para bater com a convencao do enum existente).
 */
@Data
public class UpdateTableStatusRequest {

    @NotBlank(message = "Status e obrigatorio")
    @Pattern(
            regexp = "(?i)^(AVAILABLE|OCCUPIED|RESERVED|CLEANING|available|occupied|reserved|cleaning)$",
            message = "Status invalido. Use: AVAILABLE, OCCUPIED, RESERVED ou CLEANING"
    )
    private String status;
}
