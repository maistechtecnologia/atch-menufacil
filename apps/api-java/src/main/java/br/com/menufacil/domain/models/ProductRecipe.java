package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Liga um produto a um item de inventario (insumo) com a quantidade consumida
 * por unidade vendida. Quando o pedido confirma, o estoque do item e abatido
 * proporcionalmente.
 */
@Getter
@Setter
@Entity
@Table(name = "product_recipes")
public class ProductRecipe extends BaseEntity {

    @Column(name = "product_id", columnDefinition = "uuid", nullable = false)
    private UUID productId;

    @Column(name = "inventory_item_id", columnDefinition = "uuid", nullable = false)
    private UUID inventoryItemId;

    @Column(name = "quantity_per_unit", nullable = false, precision = 12, scale = 3)
    private BigDecimal quantityPerUnit = BigDecimal.ONE;
}
