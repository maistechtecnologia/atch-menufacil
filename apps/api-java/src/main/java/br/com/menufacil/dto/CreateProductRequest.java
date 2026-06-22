package br.com.menufacil.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class CreateProductRequest {

    @NotBlank(message = "Nome é obrigatório")
    private String name;

    private String description;

    @NotNull(message = "Preço base é obrigatório")
    private BigDecimal basePrice;

    private String categoryId;

    private String imageUrl;

    private Boolean isActive = true;

    private Integer sortOrder = 0;

    /** Tags alimentares — front envia JSON array de strings. */
    private List<String> dietaryTags;

    private String variationType;

    private Integer maxFlavors;

    /** Variações de produto (ex: tamanhos/sabores) — front envia array de objetos. */
    private List<VariationRequest> variations;

    /** IDs dos grupos de extras vinculados ao produto. */
    private List<String> extraGroupIds;

    /** Seleções mínimas de variação (0 = opcional). */
    private Integer minVariations = 0;

    /** Seleções máximas de variação (0 = sem limite). */
    private Integer maxVariations = 0;

    @Data
    public static class VariationRequest {
        private String id;
        private String name;
        private String description;
        private BigDecimal price;
    }
}
