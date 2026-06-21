package br.com.menufacil.repository;

import br.com.menufacil.domain.models.ProductRecipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductRecipeRepository extends JpaRepository<ProductRecipe, UUID> {

    List<ProductRecipe> findByTenantIdAndProductId(UUID tenantId, UUID productId);

    Optional<ProductRecipe> findByTenantIdAndProductIdAndInventoryItemId(
            UUID tenantId, UUID productId, UUID inventoryItemId);
}
