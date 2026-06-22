package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class ProductRecipeResponse {

    private String id;
    private String productId;
    private String inventoryItemId;
    private BigDecimal quantityPerUnit;
}
