package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
public class SaveAbandonedCartRequest {

    @NotNull(message = "ID do cliente é obrigatório")
    private UUID customerId;

    /** Itens do carrinho — front envia JSON array de objetos. */
    @NotNull(message = "Itens do carrinho são obrigatórios")
    private List<Map<String, Object>> items;

    @NotNull(message = "Total é obrigatório")
    private BigDecimal total;
}
