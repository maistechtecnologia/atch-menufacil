package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class ProductRecipeRequest {

    @NotNull(message = "product_id e obrigatorio")
    @JsonProperty("product_id")
    @JsonAlias("productId")
    private UUID productId;

    @NotNull(message = "inventory_item_id e obrigatorio")
    @JsonProperty("inventory_item_id")
    @JsonAlias("inventoryItemId")
    private UUID inventoryItemId;

    @Positive(message = "quantity_per_unit deve ser positivo")
    @JsonProperty("quantity_per_unit")
    @JsonAlias("quantityPerUnit")
    private BigDecimal quantityPerUnit;
}
