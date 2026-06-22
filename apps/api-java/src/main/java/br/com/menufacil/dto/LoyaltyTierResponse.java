package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class LoyaltyTierResponse {

    private String id;
    private String name;
    private int minPoints;
    private BigDecimal multiplier;
    private List<String> benefits;
    private String icon;
    private String color;
    private int sortOrder;
}
