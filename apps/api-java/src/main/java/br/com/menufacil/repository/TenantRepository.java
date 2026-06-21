package br.com.menufacil.repository;

import br.com.menufacil.domain.models.Tenant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Atencao: o campo na entidade {@link Tenant} se chama {@code active} (Lombok
 * @Getter gera {@code isActive()} mas a property bean e {@code active}). Por isso
 * os derived queries usam {@code Active}, nao {@code IsActive} — Spring Data
 * resolve property pelo nome bean, nao pelo nome do getter. Mesma armadilha
 * vale pra JPQL: usar {@code t.active}, nao {@code t.isActive}.
 */
@Repository
public interface TenantRepository extends JpaRepository<Tenant, UUID> {
    Optional<Tenant> findBySlugAndActiveTrue(String slug);
    Optional<Tenant> findBySlug(String slug);

    long countByActiveTrue();
    long countByDeletedAtIsNull();
    long countByActiveTrueAndDeletedAtIsNull();

    @Query("SELECT t FROM Tenant t WHERE " +
            "(CAST(:search AS string) IS NULL OR LOWER(t.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) OR LOWER(t.slug) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
            "AND (:active IS NULL OR t.active = :active) " +
            "AND (:deleted = true OR t.deletedAt IS NULL)")
    Page<Tenant> findWithFilters(
            @Param("search") String search,
            @Param("active") Boolean active,
            @Param("deleted") boolean deleted,
            Pageable pageable);

    @Query("SELECT t.planId, COUNT(t) FROM Tenant t WHERE t.deletedAt IS NULL GROUP BY t.planId")
    List<Object[]> countByPlanGrouped();
}
