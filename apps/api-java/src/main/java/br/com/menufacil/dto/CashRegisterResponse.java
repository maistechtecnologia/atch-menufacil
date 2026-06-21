package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class CashRegisterResponse {

    private String id;

    @JsonProperty("opened_by")
    private String openedBy;

    @JsonProperty("closed_by")
    private String closedBy;

    @JsonProperty("opened_at")
    private LocalDateTime openedAt;

    @JsonProperty("closed_at")
    private LocalDateTime closedAt;

    @JsonProperty("opening_balance")
    private BigDecimal openingBalance;

    @JsonProperty("closing_balance")
    private BigDecimal closingBalance;

    private String notes;

    @JsonProperty("is_open")
    private boolean open;
}
