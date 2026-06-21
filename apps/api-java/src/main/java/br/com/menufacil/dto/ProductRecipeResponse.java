package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class ProductRecipeResponse {

    private String id;

    @JsonProperty("product_id")
    private String productId;

    @JsonProperty("inventory_item_id")
    private String inventoryItemId;

    @JsonProperty("quantity_per_unit")
    private BigDecimal quantityPerUnit;
}
