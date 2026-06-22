package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class ProductRecipeRequest {

    @NotNull(message = "productId e obrigatorio")
    private UUID productId;

    @NotNull(message = "inventoryItemId e obrigatorio")
    private UUID inventoryItemId;

    @Positive(message = "quantityPerUnit deve ser positivo")
    private BigDecimal quantityPerUnit;
}
