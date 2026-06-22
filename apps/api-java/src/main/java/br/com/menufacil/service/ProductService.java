package br.com.menufacil.service;

import br.com.menufacil.converter.ProductConverter;
import br.com.menufacil.domain.models.ExtraGroup;
import br.com.menufacil.domain.models.Product;
import br.com.menufacil.domain.models.ProductVariation;
import br.com.menufacil.dto.CreateProductRequest;
import br.com.menufacil.dto.ProductResponse;
import br.com.menufacil.repository.ExtraGroupRepository;
import br.com.menufacil.repository.ProductRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final ExtraGroupRepository extraGroupRepository;
    private final ProductConverter productConverter;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public List<ProductResponse> findActiveByTenant(UUID tenantId) {
        return productRepository.findByTenantIdAndActiveTrue(tenantId).stream()
                .map(productConverter::toResponse)
                .toList();
    }

    public List<ProductResponse> findAllByTenant(UUID tenantId) {
        return productRepository.findByTenantId(tenantId).stream()
                .map(productConverter::toResponse)
                .toList();
    }

    public ProductResponse findById(UUID id, UUID tenantId) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Produto não encontrado"));

        validateTenant(product, tenantId);
        return productConverter.toResponse(product);
    }

    @Transactional
    public ProductResponse create(UUID tenantId, CreateProductRequest request) {
        Product product = productConverter.toEntity(request);
        product.setTenantId(tenantId);

        // Wire variations
        buildVariations(request, product);

        // Wire extra groups
        product.setExtraGroups(loadExtraGroups(tenantId, request.getExtraGroupIds()));

        product = productRepository.save(product);
        log.info("Produto criado: {} no tenant {}", product.getName(), tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("price", product.getBasePrice() != null ? product.getBasePrice().toPlainString() : null);
            details.put("categoryId", product.getCategoryId() != null ? product.getCategoryId().toString() : null);
            details.put("active", product.isActive());
            auditLogService.log(
                    product.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "create",
                    "product",
                    product.getId(),
                    product.getName(),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de criação de produto: {}", e.getMessage());
        }

        return productConverter.toResponse(product);
    }

    @Transactional
    public ProductResponse update(UUID id, UUID tenantId, CreateProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Produto não encontrado"));

        validateTenant(product, tenantId);

        BigDecimal oldPrice = product.getBasePrice();
        boolean oldActive = product.isActive();

        productConverter.updateFromRequest(request, product);

        // Reset variations (orphanRemoval deletes removed ones) and re-add from request
        product.getVariations().clear();
        buildVariations(request, product);

        // Reset extra groups and re-load from ids
        product.getExtraGroups().clear();
        product.setExtraGroups(loadExtraGroups(tenantId, request.getExtraGroupIds()));

        product = productRepository.save(product);
        log.info("Produto atualizado: {} no tenant {}", product.getName(), tenantId);

        try {
            boolean priceChanged = oldPrice == null
                    ? product.getBasePrice() != null
                    : product.getBasePrice() == null || oldPrice.compareTo(product.getBasePrice()) != 0;
            Map<String, Object> details = new HashMap<>();
            details.put("priceChanged", priceChanged);
            details.put("active", product.isActive());
            if (oldActive != product.isActive()) {
                details.put("activeChanged", true);
            }
            auditLogService.log(
                    product.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "update",
                    "product",
                    product.getId(),
                    product.getName(),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de atualização de produto: {}", e.getMessage());
        }

        return productConverter.toResponse(product);
    }

    @Transactional
    public void delete(UUID id, UUID tenantId) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Produto não encontrado"));

        validateTenant(product, tenantId);

        UUID productId = product.getId();
        String productName = product.getName();
        UUID productTenantId = product.getTenantId();

        productRepository.delete(product);
        log.info("Produto removido: {} no tenant {}", id, tenantId);

        try {
            auditLogService.log(
                    productTenantId,
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "delete",
                    "product",
                    productId,
                    productName,
                    null,
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de remoção de produto: {}", e.getMessage());
        }
    }

    /**
     * Constrói e adiciona as variações de uma request ao produto,
     * definindo sort_order pelo índice da lista.
     */
    private void buildVariations(CreateProductRequest request, Product product) {
        List<CreateProductRequest.VariationRequest> vReqs =
                request.getVariations() != null ? request.getVariations() : Collections.emptyList();
        for (int i = 0; i < vReqs.size(); i++) {
            CreateProductRequest.VariationRequest vr = vReqs.get(i);
            ProductVariation variation = new ProductVariation();
            variation.setName(vr.getName());
            variation.setDescription(vr.getDescription());
            variation.setPrice(vr.getPrice() != null ? vr.getPrice() : BigDecimal.ZERO);
            variation.setSortOrder(i);
            product.addVariation(variation);
        }
    }

    /**
     * Carrega ExtraGroups pelo id, validando que pertencem ao tenant.
     * Ids inválidos ou de outro tenant são silenciosamente ignorados.
     */
    private List<ExtraGroup> loadExtraGroups(UUID tenantId, List<String> extraGroupIds) {
        if (extraGroupIds == null || extraGroupIds.isEmpty()) return new ArrayList<>();
        List<UUID> ids = extraGroupIds.stream()
                .map(id -> {
                    try { return UUID.fromString(id); } catch (Exception e) { return null; }
                })
                .filter(id -> id != null)
                .toList();
        if (ids.isEmpty()) return new ArrayList<>();
        return extraGroupRepository.findAllById(ids).stream()
                .filter(eg -> tenantId.equals(eg.getTenantId()))
                .toList();
    }

    private void validateTenant(Product product, UUID tenantId) {
        if (!product.getTenantId().equals(tenantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }
    }

    private String getCurrentUserEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : null;
    }

    private UUID getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return null;
        Object details = auth.getDetails();
        if (details instanceof Claims claims) {
            String userId = claims.get("userId", String.class);
            if (userId != null && !userId.isBlank()) {
                try { return UUID.fromString(userId); } catch (IllegalArgumentException ignored) {}
            }
        }
        return null;
    }

    private String getCurrentIpAddress() {
        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes)
                    RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest req = attrs.getRequest();
                String forwarded = req.getHeader("X-Forwarded-For");
                if (forwarded != null && !forwarded.isBlank()) {
                    return forwarded.split(",")[0].trim();
                }
                return req.getRemoteAddr();
            }
        } catch (Exception ignored) {}
        return null;
    }

    private String serializeDetails(Map<String, Object> details) {
        if (details == null || details.isEmpty()) return null;
        try {
            return objectMapper.writeValueAsString(details);
        } catch (Exception e) {
            return details.toString();
        }
    }

    /**
     * Operacao em massa: aplica action a uma lista de productIds.
     * Actions suportadas: activate, deactivate, delete, set_price (com value),
     * adjust_price (com value + adjustment_type=percentage|fixed).
     */
    @Transactional
    public int bulkAction(UUID tenantId, Map<String, Object> body) {
        String action = (String) body.get("action");
        @SuppressWarnings("unchecked")
        List<String> idStrings = (List<String>) body.getOrDefault("ids", List.of());
        if (idStrings.isEmpty() || action == null) return 0;

        List<UUID> ids = idStrings.stream().map(UUID::fromString).toList();
        List<Product> products = productRepository.findAllById(ids).stream()
                .filter(p -> tenantId.equals(p.getTenantId()))
                .toList();

        int affected = 0;
        for (Product p : products) {
            switch (action) {
                case "activate" -> { p.setActive(true); affected++; }
                case "deactivate" -> { p.setActive(false); affected++; }
                case "delete" -> { p.setDeletedAt(java.time.LocalDateTime.now()); affected++; }
                case "set_price" -> {
                    Object v = body.get("value");
                    if (v != null) {
                        p.setBasePrice(new BigDecimal(v.toString()));
                        affected++;
                    }
                }
                case "adjust_price" -> {
                    Object v = body.get("value");
                    String type = (String) body.getOrDefault("adjustment_type", "percentage");
                    if (v != null && p.getBasePrice() != null) {
                        BigDecimal val = new BigDecimal(v.toString());
                        if ("percentage".equals(type)) {
                            BigDecimal factor = BigDecimal.ONE.add(
                                    val.divide(BigDecimal.valueOf(100), 4, java.math.RoundingMode.HALF_UP));
                            p.setBasePrice(p.getBasePrice().multiply(factor).setScale(2, java.math.RoundingMode.HALF_UP));
                        } else {
                            p.setBasePrice(p.getBasePrice().add(val).setScale(2, java.math.RoundingMode.HALF_UP));
                        }
                        affected++;
                    }
                }
                default -> { /* ignora */ }
            }
        }
        productRepository.saveAll(products);
        log.info("Bulk product action '{}' afetou {} produto(s) no tenant {}", action, affected, tenantId);
        return affected;
    }

    /**
     * Reordena produtos no menu via body {@code {items: [{id, sort_order}]}}.
     */
    @Transactional
    @SuppressWarnings("unchecked")
    public void reorder(UUID tenantId, Map<String, Object> body) {
        List<Map<String, Object>> items = (List<Map<String, Object>>) body.getOrDefault("items", List.of());
        if (items.isEmpty()) return;

        Map<UUID, Integer> orderByProductId = new HashMap<>();
        for (Map<String, Object> it : items) {
            try {
                UUID id = UUID.fromString(String.valueOf(it.get("id")));
                int order = Integer.parseInt(String.valueOf(it.get("sort_order")));
                orderByProductId.put(id, order);
            } catch (Exception ignored) { /* skip malformed */ }
        }
        List<Product> products = productRepository.findAllById(orderByProductId.keySet()).stream()
                .filter(p -> tenantId.equals(p.getTenantId()))
                .toList();
        for (Product p : products) {
            Integer newOrder = orderByProductId.get(p.getId());
            if (newOrder != null) p.setSortOrder(newOrder);
        }
        productRepository.saveAll(products);
        log.info("Reorder aplicado a {} produto(s) no tenant {}", products.size(), tenantId);
    }
}
