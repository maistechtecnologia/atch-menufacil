package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class DeliveryZoneResponse {
    private String id;
    private String name;
    private BigDecimal fee;
    private List<String> neighborhoods;
    private String polygon;
    private int minDeliveryTime;
    private int maxDeliveryTime;
    private String createdAt;
}
