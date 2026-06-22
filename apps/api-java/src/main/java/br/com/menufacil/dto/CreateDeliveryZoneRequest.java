package br.com.menufacil.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class CreateDeliveryZoneRequest {

    @NotBlank(message = "Nome é obrigatório")
    private String name;

    private BigDecimal fee;

    /** Lista de bairros — front envia JSON array de strings. */
    private List<String> neighborhoods;

    private String polygon;
    private int minDeliveryTime;
    private int maxDeliveryTime;
}
