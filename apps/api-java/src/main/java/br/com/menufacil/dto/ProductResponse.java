package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ProductResponse {
    private String id;
    private String name;
    private String description;
    private BigDecimal basePrice;
    private String imageUrl;
    private boolean active;
    private String categoryId;
    private List<String> dietaryTags;
    private int sortOrder;
    private String variationType;
    private Integer maxFlavors;
    private Integer minVariations;
    private Integer maxVariations;
}
