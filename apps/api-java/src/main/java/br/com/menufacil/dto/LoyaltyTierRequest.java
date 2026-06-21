package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
public class LoyaltyTierRequest {

    @NotBlank(message = "Nome do tier e obrigatorio")
    private String name;

    @PositiveOrZero(message = "min_points nao pode ser negativo")
    @JsonProperty("min_points")
    @JsonAlias("minPoints")
    private int minPoints = 0;

    private BigDecimal multiplier = BigDecimal.ONE;

    private List<String> benefits = new ArrayList<>();

    private String icon = "medal";

    private String color = "#CD7F32";

    @JsonProperty("sort_order")
    @JsonAlias("sortOrder")
    private int sortOrder = 0;
}
