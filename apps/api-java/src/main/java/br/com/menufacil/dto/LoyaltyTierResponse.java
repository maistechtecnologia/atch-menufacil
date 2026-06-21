package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class LoyaltyTierResponse {

    private String id;
    private String name;

    @JsonProperty("min_points")
    private int minPoints;

    private BigDecimal multiplier;

    private List<String> benefits;

    private String icon;
    private String color;

    @JsonProperty("sort_order")
    private int sortOrder;
}
