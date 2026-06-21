package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Turno de caixa do PDV. Um tenant tem no maximo um turno aberto
 * ({@code closedAt IS NULL}) por vez. Aberto pelo user via /orders/cash-register/open;
 * fechado pelo mesmo endpoint /close.
 */
@Getter
@Setter
@Entity
@Table(name = "cash_registers")
public class CashRegister extends BaseEntity {

    @Column(name = "opened_by", columnDefinition = "uuid", nullable = false)
    private UUID openedBy;

    @Column(name = "closed_by", columnDefinition = "uuid")
    private UUID closedBy;

    @Column(name = "opened_at", nullable = false)
    private LocalDateTime openedAt = LocalDateTime.now();

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "opening_balance", nullable = false, precision = 10, scale = 2)
    private BigDecimal openingBalance = BigDecimal.ZERO;

    @Column(name = "closing_balance", precision = 10, scale = 2)
    private BigDecimal closingBalance;

    @Column(length = 500)
    private String notes;

    public boolean isOpen() {
        return closedAt == null;
    }
}
