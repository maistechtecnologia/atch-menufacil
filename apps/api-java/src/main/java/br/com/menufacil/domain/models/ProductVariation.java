package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Variação de produto (ex.: tamanho P/M/G, sabor chocolate/morango).
 * Associada a um {@link Product} via ManyToOne com cascade na direção inversa.
 */
@Getter
@Setter
@Entity
@Table(name = "product_variations")
public class ProductVariation extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;
}
