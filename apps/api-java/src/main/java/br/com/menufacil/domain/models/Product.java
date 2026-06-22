package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Entity
@Table(name = "products")
public class Product extends BaseEntity {

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "base_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "sort_order")
    private int sortOrder;

    @Column(name = "category_id", columnDefinition = "uuid")
    private UUID categoryId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "dietary_tags", columnDefinition = "jsonb")
    private List<String> dietaryTags;

    @Column(name = "variation_type")
    private String variationType;

    @Column(name = "max_flavors")
    private Integer maxFlavors;

    @Column(name = "min_variations")
    private Integer minVariations = 0;

    @Column(name = "max_variations")
    private Integer maxVariations = 0;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("sortOrder ASC")
    private List<ProductVariation> variations = new ArrayList<>();

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "product_extra_groups",
            joinColumns = @JoinColumn(name = "product_id"),
            inverseJoinColumns = @JoinColumn(name = "extra_group_id")
    )
    private List<ExtraGroup> extraGroups = new ArrayList<>();

    /** Helper pra adicionar variação mantendo referência bidirecional. */
    public void addVariation(ProductVariation variation) {
        variations.add(variation);
        variation.setProduct(this);
    }
}
