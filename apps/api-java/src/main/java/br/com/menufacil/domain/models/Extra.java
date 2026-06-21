package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Item individual de um {@link ExtraGroup} (ex.: "Bacon" no grupo "Adicionais").
 */
@Getter
@Setter
@Entity
@Table(name = "extras")
public class Extra extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "extra_group_id", nullable = false)
    private ExtraGroup extraGroup;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;
}
