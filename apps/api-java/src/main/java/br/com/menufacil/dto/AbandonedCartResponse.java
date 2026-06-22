package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class AbandonedCartResponse {
    private String id;
    private String customerId;
    private List<Map<String, Object>> items;
    private BigDecimal total;
    private boolean recovered;
    private LocalDateTime recoveredAt;
    private boolean notificationSent;
    private LocalDateTime createdAt;
}
