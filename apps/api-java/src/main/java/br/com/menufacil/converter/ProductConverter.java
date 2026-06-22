package br.com.menufacil.converter;

import br.com.menufacil.domain.models.ExtraGroup;
import br.com.menufacil.domain.models.Product;
import br.com.menufacil.domain.models.ProductVariation;
import br.com.menufacil.dto.CreateProductRequest;
import br.com.menufacil.dto.ProductResponse;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.Collections;
import java.util.List;

@Mapper(componentModel = "spring")
public interface ProductConverter {

    @Mapping(target = "id", expression = "java(product.getId().toString())")
    @Mapping(target = "categoryId", expression = "java(product.getCategoryId() != null ? product.getCategoryId().toString() : null)")
    @Mapping(target = "variations", ignore = true)
    @Mapping(target = "extraGroupIds", ignore = true)
    ProductResponse toResponse(Product product);

    @AfterMapping
    default void mapVariationsAndExtraGroups(Product product, @MappingTarget ProductResponse.ProductResponseBuilder response) {
        // Map variations
        List<ProductResponse.VariationResponse> variations =
                product.getVariations() == null ? Collections.emptyList() :
                product.getVariations().stream()
                        .map(v -> ProductResponse.VariationResponse.builder()
                                .id(v.getId() != null ? v.getId().toString() : null)
                                .name(v.getName())
                                .description(v.getDescription())
                                .price(v.getPrice())
                                .build())
                        .toList();
        response.variations(variations);

        // Map extra group IDs
        List<String> extraGroupIds =
                product.getExtraGroups() == null ? Collections.emptyList() :
                product.getExtraGroups().stream()
                        .map(eg -> eg.getId().toString())
                        .toList();
        response.extraGroupIds(extraGroupIds);
    }

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tenantId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "variations", ignore = true)
    @Mapping(target = "extraGroups", ignore = true)
    @Mapping(target = "categoryId", expression = "java(request.getCategoryId() != null ? java.util.UUID.fromString(request.getCategoryId()) : null)")
    @Mapping(target = "active", source = "isActive")
    Product toEntity(CreateProductRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "tenantId", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "variations", ignore = true)
    @Mapping(target = "extraGroups", ignore = true)
    @Mapping(target = "categoryId", expression = "java(request.getCategoryId() != null ? java.util.UUID.fromString(request.getCategoryId()) : null)")
    @Mapping(target = "active", source = "isActive")
    void updateFromRequest(CreateProductRequest request, @MappingTarget Product product);

    /** Mapeia uma variação de domínio para DTO de resposta. Usado internamente. */
    default ProductResponse.VariationResponse toVariationResponse(ProductVariation variation) {
        if (variation == null) return null;
        return ProductResponse.VariationResponse.builder()
                .id(variation.getId() != null ? variation.getId().toString() : null)
                .name(variation.getName())
                .description(variation.getDescription())
                .price(variation.getPrice())
                .build();
    }
}
