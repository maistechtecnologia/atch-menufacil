package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;

/**
 * Tier do programa de fidelidade (ex.: Bronze, Prata, Ouro).
 * O tier ativo do customer e o {@code LoyaltyTier} com maior {@code minPoints}
 * cujo valor seja menor ou igual a {@code customer.loyaltyPoints}.
 */
@Getter
@Setter
@Entity
@Table(name = "loyalty_tiers")
public class LoyaltyTier extends BaseEntity {

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "min_points", nullable = false)
    private int minPoints = 0;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal multiplier = BigDecimal.ONE;

    /** Lista de strings persistida como JSONB (ex.: ["frete gratis", "10% desconto"]). */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private String benefits = "[]";

    @Column(nullable = false, length = 60)
    private String icon = "medal";

    @Column(nullable = false, length = 20)
    private String color = "#CD7F32";

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;
}
