package br.com.menufacil.service;

import br.com.menufacil.domain.enums.UserRole;
import br.com.menufacil.domain.models.Tenant;
import br.com.menufacil.domain.models.User;
import br.com.menufacil.dto.*;
import br.com.menufacil.repository.TenantRepository;
import br.com.menufacil.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SuperAdminService {

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Estatísticas gerais do dashboard super admin.
     */
    public SuperAdminStatsResponse getDashboardStats() {
        long totalTenants = tenantRepository.countByDeletedAtIsNull();
        long activeTenants = tenantRepository.countByActiveTrueAndDeletedAtIsNull();
        long totalUsers = userRepository.count();

        // MRR simplificado: contar tenants ativos (em produção, fazer JOIN com tabela plans)
        // Por enquanto usa valor fixo por plano como placeholder
        BigDecimal mrr = BigDecimal.valueOf(activeTenants).multiply(BigDecimal.valueOf(99.90));

        // Tenants agrupados por plano
        List<Object[]> planCounts = tenantRepository.countByPlanGrouped();
        List<SuperAdminStatsResponse.TenantsByPlan> tenantsByPlan = planCounts.stream()
                .map(row -> SuperAdminStatsResponse.TenantsByPlan.builder()
                        .planId(row[0] != null ? row[0].toString() : "sem_plano")
                        .planName(row[0] != null ? row[0].toString() : "Sem plano")
                        .count((Long) row[1])
                        .build())
                .collect(Collectors.toList());

        return SuperAdminStatsResponse.builder()
                .totalTenants(totalTenants)
                .activeTenants(activeTenants)
                .totalUsers(totalUsers)
                .mrr(mrr)
                .tenantsByPlan(tenantsByPlan)
                .build();
    }

    /**
     * Lista paginada de tenants com filtros.
     */
    public Page<TenantListResponse> listTenants(String search, Boolean isActive, boolean deleted,
                                                 int page, int limit) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Tenant> tenants = tenantRepository.findWithFilters(search, isActive, deleted, pageable);

        return tenants.map(tenant -> TenantListResponse.builder()
                .id(tenant.getId())
                .name(tenant.getName())
                .slug(tenant.getSlug())
                .logoUrl(tenant.getLogoUrl())
                .phone(tenant.getPhone())
                .isActive(tenant.isActive())
                .planId(tenant.getPlanId())
                .userCount(userRepository.countByTenantId(tenant.getId()))
                .createdAt(tenant.getCreatedAt())
                .deletedAt(tenant.getDeletedAt())
                .build());
    }

    /**
     * Detalhe de um tenant com seus usuários.
     */
    public TenantDetailResponse getTenantDetail(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Tenant não encontrado"));

        List<User> users = userRepository.findByTenantId(tenantId);
        List<TenantDetailResponse.UserSummary> userSummaries = users.stream()
                .map(user -> TenantDetailResponse.UserSummary.builder()
                        .id(user.getId())
                        .name(user.getName())
                        .email(user.getEmail())
                        .systemRole(user.getSystemRole().name())
                        .isActive(user.isActive())
                        .build())
                .collect(Collectors.toList());

        return TenantDetailResponse.builder()
                .id(tenant.getId())
                .name(tenant.getName())
                .slug(tenant.getSlug())
                .logoUrl(tenant.getLogoUrl())
                .bannerUrl(tenant.getBannerUrl())
                .primaryColor(tenant.getPrimaryColor())
                .secondaryColor(tenant.getSecondaryColor())
                .accentColor(tenant.getAccentColor())
                .phone(tenant.getPhone())
                .address(tenant.getAddress())
                .businessHours(tenant.getBusinessHours())
                .minOrderValue(tenant.getMinOrderValue())
                .isActive(tenant.isActive())
                .planId(tenant.getPlanId())
                .orderModes(tenant.getOrderModes())
                .paymentConfig(tenant.getPaymentConfig())
                .cancelTimeLimit(tenant.getCancelTimeLimit())
                .createdAt(tenant.getCreatedAt())
                .updatedAt(tenant.getUpdatedAt())
                .deletedAt(tenant.getDeletedAt())
                .users(userSummaries)
                .build();
    }

    /**
     * Cria tenant com usuário admin vinculado.
     */
    @Transactional
    public TenantDetailResponse createTenantWithAdmin(CreateTenantWithAdminRequest request) {
        // Validar slug único
        if (tenantRepository.findBySlug(request.getSlug()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Já existe um tenant com o slug: " + request.getSlug());
        }

        // Validar email único
        if (userRepository.existsByEmail(request.getAdminEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Já existe um usuário com o e-mail: " + request.getAdminEmail());
        }

        // Criar tenant
        Tenant tenant = new Tenant();
        tenant.setName(request.getName());
        tenant.setSlug(request.getSlug());
        tenant.setPhone(request.getPhone());
        tenant.setAddress(request.getAddress());
        tenant.setActive(true);

        if (request.getPlanId() != null && !request.getPlanId().isBlank()) {
            tenant.setPlanId(UUID.fromString(request.getPlanId()));
        }

        tenant = tenantRepository.save(tenant);
        log.info("Tenant '{}' criado pelo super admin", tenant.getName());

        // Criar roles padrão do tenant (Manager, Cashier, Kitchen, Waiter)
        // via função PL/pgSQL definida na migration V4
        entityManager.createNativeQuery("SELECT create_default_roles_for_tenant(:tenantId)")
                .setParameter("tenantId", tenant.getId())
                .getSingleResult();
        log.info("Roles padrão criadas para tenant '{}'", tenant.getName());

        // Criar usuário admin
        User adminUser = new User();
        adminUser.setName(request.getAdminName());
        adminUser.setEmail(request.getAdminEmail());
        adminUser.setPasswordHash(passwordEncoder.encode(request.getAdminPassword()));
        adminUser.setSystemRole(UserRole.admin);
        adminUser.setTenantId(tenant.getId());
        adminUser.setActive(true);

        userRepository.save(adminUser);
        log.info("Admin '{}' criado para tenant '{}'", adminUser.getEmail(), tenant.getName());

        // Audit log
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("slug", tenant.getSlug());
        details.put("adminEmail", adminUser.getEmail());
        auditLogService.log(
                tenant.getId(),
                getCurrentUserId(),
                getCurrentUserEmail(),
                "create",
                "tenant",
                tenant.getId(),
                tenant.getName(),
                serializeDetails(details),
                getCurrentIpAddress()
        );

        // Notificar admin do novo tenant por e-mail (SES via NotificationWorker)
        try {
            String content = buildTenantWelcomeEmail(tenant, adminUser, request.getAdminPassword());
            CreateNotificationRequest notif = new CreateNotificationRequest();
            notif.setChannel("email");
            notif.setRecipient(adminUser.getEmail());
            notif.setContent(content);
            notificationService.create(tenant.getId(), notif);
            log.info("Notificação de boas-vindas agendada para admin {} do tenant {}", adminUser.getEmail(), tenant.getSlug());
        } catch (Exception e) {
            log.warn("Falha agendando notificação de boas-vindas para tenant {}: {}", tenant.getSlug(), e.getMessage());
        }

        return getTenantDetail(tenant.getId());
    }

    private String buildTenantWelcomeEmail(Tenant tenant, User admin, String temporaryPassword) {
        String loginUrl = "https://" + tenant.getSlug() + ".menufacil.maistechtecnologia.com.br/admin";
        return "Olá " + admin.getName() + ",\n\n"
                + "Seu restaurante \"" + tenant.getName() + "\" foi criado com sucesso no MenuFácil!\n\n"
                + "Acesse o painel administrativo:\n"
                + loginUrl + "\n\n"
                + "Credenciais de primeiro acesso:\n"
                + "  E-mail: " + admin.getEmail() + "\n"
                + "  Senha: " + temporaryPassword + "\n\n"
                + "Recomendamos alterar a senha após o primeiro acesso.\n\n"
                + "Equipe MenuFácil";
    }

    /**
     * Atualiza dados de um tenant.
     */
    @Transactional
    public TenantDetailResponse updateTenant(UUID tenantId, UpdateTenantRequest request) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Tenant não encontrado"));

        Map<String, Object> changes = new LinkedHashMap<>();

        if (request.getName() != null) {
            changes.put("name", request.getName());
            tenant.setName(request.getName());
        }
        if (request.getSlug() != null) {
            // Validar slug único (exceto o próprio)
            tenantRepository.findBySlug(request.getSlug())
                    .filter(t -> !t.getId().equals(tenantId))
                    .ifPresent(t -> {
                        throw new ResponseStatusException(HttpStatus.CONFLICT,
                                "Já existe um tenant com o slug: " + request.getSlug());
                    });
            changes.put("slug", request.getSlug());
            tenant.setSlug(request.getSlug());
        }
        if (request.getPhone() != null) {
            changes.put("phone", request.getPhone());
            tenant.setPhone(request.getPhone());
        }
        if (request.getAddress() != null) {
            changes.put("address", request.getAddress());
            tenant.setAddress(request.getAddress());
        }
        if (request.getLogoUrl() != null) {
            changes.put("logoUrl", request.getLogoUrl());
            tenant.setLogoUrl(request.getLogoUrl());
        }
        if (request.getBannerUrl() != null) {
            changes.put("bannerUrl", request.getBannerUrl());
            tenant.setBannerUrl(request.getBannerUrl());
        }
        if (request.getPrimaryColor() != null) {
            changes.put("primaryColor", request.getPrimaryColor());
            tenant.setPrimaryColor(request.getPrimaryColor());
        }
        if (request.getSecondaryColor() != null) {
            changes.put("secondaryColor", request.getSecondaryColor());
            tenant.setSecondaryColor(request.getSecondaryColor());
        }
        if (request.getAccentColor() != null) {
            changes.put("accentColor", request.getAccentColor());
            tenant.setAccentColor(request.getAccentColor());
        }
        if (request.getBusinessHours() != null) {
            changes.put("businessHours", request.getBusinessHours());
            tenant.setBusinessHours(request.getBusinessHours());
        }
        if (request.getOrderModes() != null) {
            changes.put("orderModes", request.getOrderModes());
            tenant.setOrderModes(request.getOrderModes());
        }
        if (request.getPaymentConfig() != null) {
            changes.put("paymentConfig", request.getPaymentConfig());
            tenant.setPaymentConfig(request.getPaymentConfig());
        }
        if (request.getCancelTimeLimit() != null) {
            changes.put("cancelTimeLimit", request.getCancelTimeLimit());
            tenant.setCancelTimeLimit(request.getCancelTimeLimit());
        }
        if (request.getPlanId() != null) {
            changes.put("planId", request.getPlanId());
            tenant.setPlanId(request.getPlanId().isBlank() ? null : UUID.fromString(request.getPlanId()));
        }

        tenantRepository.save(tenant);
        log.info("Tenant '{}' atualizado pelo super admin", tenant.getName());

        // Audit log
        auditLogService.log(
                tenant.getId(),
                getCurrentUserId(),
                getCurrentUserEmail(),
                "update",
                "tenant",
                tenant.getId(),
                tenant.getName(),
                serializeDetails(changes),
                getCurrentIpAddress()
        );

        return getTenantDetail(tenantId);
    }

    /**
     * Ativar/desativar tenant.
     */
    @Transactional
    public TenantDetailResponse toggleActive(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Tenant não encontrado"));

        tenant.setActive(!tenant.isActive());
        tenantRepository.save(tenant);

        String action = tenant.isActive() ? "ativado" : "desativado";
        log.info("Tenant '{}' {} pelo super admin", tenant.getName(), action);

        // Audit log
        String auditAction = tenant.isActive() ? "activate" : "deactivate";
        auditLogService.log(
                tenant.getId(),
                getCurrentUserId(),
                getCurrentUserEmail(),
                auditAction,
                "tenant",
                tenant.getId(),
                tenant.getName(),
                null,
                getCurrentIpAddress()
        );

        return getTenantDetail(tenantId);
    }

    /**
     * Soft delete: marca deletedAt.
     */
    @Transactional
    public void softDelete(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Tenant não encontrado"));

        tenant.setDeletedAt(LocalDateTime.now());
        tenant.setActive(false);
        tenantRepository.save(tenant);
        log.info("Tenant '{}' soft-deletado pelo super admin", tenant.getName());

        // Audit log
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("deleteType", "soft");
        auditLogService.log(
                tenant.getId(),
                getCurrentUserId(),
                getCurrentUserEmail(),
                "delete",
                "tenant",
                tenant.getId(),
                tenant.getName(),
                serializeDetails(details),
                getCurrentIpAddress()
        );
    }

    /**
     * Hard delete: remove permanentemente tenant e seus usuários.
     */
    @Transactional
    public void hardDelete(UUID tenantId) {
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Tenant não encontrado"));

        UUID tenantIdSnapshot = tenant.getId();
        String tenantNameSnapshot = tenant.getName();

        // Remover usuários vinculados
        List<User> users = userRepository.findByTenantId(tenantId);
        userRepository.deleteAll(users);

        tenantRepository.delete(tenant);
        log.warn("Tenant '{}' removido permanentemente pelo super admin", tenantNameSnapshot);

        // Audit log
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("deleteType", "hard");
        details.put("removedUsers", users.size());
        auditLogService.log(
                tenantIdSnapshot,
                getCurrentUserId(),
                getCurrentUserEmail(),
                "delete",
                "tenant",
                tenantIdSnapshot,
                tenantNameSnapshot,
                serializeDetails(details),
                getCurrentIpAddress()
        );
    }

    /**
     * Estatísticas avançadas do dashboard.
     */
    public SuperAdminAdvancedStatsResponse getAdvancedStats(String from, String to) {
        LocalDateTime fromDate;
        LocalDateTime toDate;
        try {
            fromDate = OffsetDateTime.parse(from).toLocalDateTime();
            toDate = OffsetDateTime.parse(to).toLocalDateTime();
        } catch (Exception e) {
            try {
                fromDate = java.time.LocalDate.parse(from).atStartOfDay();
                toDate = java.time.LocalDate.parse(to).atTime(23, 59, 59);
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formatos de data inválidos. Use ISO-8601.");
            }
        }

        Duration duration = Duration.between(fromDate, toDate);
        LocalDateTime prevFrom = fromDate.minus(duration);
        LocalDateTime prevTo = fromDate;

        long newTenantsCurrent = ((Number) entityManager.createNativeQuery(
                "SELECT COUNT(*) FROM tenants WHERE created_at >= :from AND created_at <= :to AND deleted_at IS NULL")
                .setParameter("from", fromDate)
                .setParameter("to", toDate)
                .getSingleResult()).longValue();

        long newTenantsPrevious = ((Number) entityManager.createNativeQuery(
                "SELECT COUNT(*) FROM tenants WHERE created_at >= :prevFrom AND created_at < :prevTo AND deleted_at IS NULL")
                .setParameter("prevFrom", prevFrom)
                .setParameter("prevTo", prevTo)
                .getSingleResult()).longValue();

        double newTenantsChange = newTenantsPrevious > 0
                ? ((double) (newTenantsCurrent - newTenantsPrevious) / newTenantsPrevious) * 100.0
                : newTenantsCurrent > 0 ? 100.0 : 0.0;

        long churnCurrent = ((Number) entityManager.createNativeQuery(
                "SELECT COUNT(*) FROM tenants WHERE is_active = false AND updated_at >= :from AND updated_at <= :to AND deleted_at IS NULL")
                .setParameter("from", fromDate)
                .setParameter("to", toDate)
                .getSingleResult()).longValue();

        long churnPrevious = ((Number) entityManager.createNativeQuery(
                "SELECT COUNT(*) FROM tenants WHERE is_active = false AND updated_at >= :prevFrom AND updated_at < :prevTo AND deleted_at IS NULL")
                .setParameter("prevFrom", prevFrom)
                .setParameter("prevTo", prevTo)
                .getSingleResult()).longValue();

        double churnChange = churnPrevious > 0
                ? ((double) (churnCurrent - churnPrevious) / churnPrevious) * 100.0
                : churnCurrent > 0 ? 100.0 : 0.0;

        List<Object[]> mrrByDayRaw = entityManager.createNativeQuery(
                "SELECT TO_CHAR(t.created_at, 'YYYY-MM-DD') as date, " +
                "COUNT(t.id) as new_tenants, " +
                "COALESCE(SUM(p.price), 0) as new_mrr " +
                "FROM tenants t " +
                "LEFT JOIN plans p ON t.plan_id = p.id " +
                "WHERE t.created_at >= :from AND t.created_at <= :to AND t.deleted_at IS NULL " +
                "GROUP BY TO_CHAR(t.created_at, 'YYYY-MM-DD') " +
                "ORDER BY date ASC")
                .setParameter("from", fromDate)
                .setParameter("to", toDate)
                .getResultList();

        List<SuperAdminAdvancedStatsResponse.MrrByDay> mrrByDay = mrrByDayRaw.stream()
                .map(row -> SuperAdminAdvancedStatsResponse.MrrByDay.builder()
                        .date((String) row[0])
                        .newTenants(((Number) row[1]).longValue())
                        .newMrr(new BigDecimal(row[2].toString()))
                        .build())
                .collect(Collectors.toList());

        List<Object[]> planDistributionRaw = entityManager.createNativeQuery(
                "SELECT COALESCE(p.name, 'Sem Plano') as plan_name, " +
                "COALESCE(p.price, 0) as plan_price, " +
                "COUNT(t.id) as tenant_count, " +
                "(COALESCE(p.price, 0) * COUNT(t.id)) as monthly_revenue " +
                "FROM tenants t " +
                "LEFT JOIN plans p ON t.plan_id = p.id " +
                "WHERE t.is_active = true AND t.deleted_at IS NULL " +
                "GROUP BY p.name, p.price " +
                "ORDER BY monthly_revenue DESC")
                .getResultList();

        List<SuperAdminAdvancedStatsResponse.PlanDistribution> planDistribution = planDistributionRaw.stream()
                .map(row -> SuperAdminAdvancedStatsResponse.PlanDistribution.builder()
                        .planName((String) row[0])
                        .planPrice(new BigDecimal(row[1].toString()))
                        .tenantCount(((Number) row[2]).longValue())
                        .monthlyRevenue(new BigDecimal(row[3].toString()))
                        .build())
                .collect(Collectors.toList());

        List<Object[]> recentSignupsRaw = entityManager.createNativeQuery(
                "SELECT t.id, t.name, t.slug, COALESCE(p.name, 'Sem Plano') as plan, " +
                "COALESCE(p.price, 0) as plan_price, t.created_at as created_at " +
                "FROM tenants t " +
                "LEFT JOIN plans p ON t.plan_id = p.id " +
                "WHERE t.deleted_at IS NULL " +
                "ORDER BY t.created_at DESC " +
                "LIMIT 5")
                .getResultList();

        List<SuperAdminAdvancedStatsResponse.RecentSignup> recentSignups = recentSignupsRaw.stream()
                .map(row -> {
                    UUID id = row[0] instanceof UUID ? (UUID) row[0] : UUID.fromString(row[0].toString());
                    LocalDateTime createdAt = null;
                    if (row[5] instanceof java.sql.Timestamp ts) {
                        createdAt = ts.toLocalDateTime();
                    } else if (row[5] instanceof LocalDateTime ldt) {
                        createdAt = ldt;
                    }
                    return SuperAdminAdvancedStatsResponse.RecentSignup.builder()
                            .id(id)
                            .name((String) row[1])
                            .slug((String) row[2])
                            .plan((String) row[3])
                            .planPrice(new BigDecimal(row[4].toString()))
                            .createdAt(createdAt)
                            .build();
                })
                .collect(Collectors.toList());

        return SuperAdminAdvancedStatsResponse.builder()
                .newTenants(SuperAdminAdvancedStatsResponse.NewTenantsStats.builder()
                        .current(newTenantsCurrent)
                        .previous(newTenantsPrevious)
                        .change(Math.round(newTenantsChange * 10.0) / 10.0)
                        .build())
                .churnedTenants(SuperAdminAdvancedStatsResponse.ChurnedTenantsStats.builder()
                        .current(churnCurrent)
                        .previous(churnPrevious)
                        .change(Math.round(churnChange * 10.0) / 10.0)
                        .build())
                .mrrByDay(mrrByDay)
                .planDistribution(planDistribution)
                .recentSignups(recentSignups)
                .build();
    }

    /**
     * Atualização em lote de tenants.
     */
    @Transactional
    public BulkUpdateTenantsResponse bulkUpdateTenants(BulkUpdateTenantsRequest request) {
        String action = request.getAction();
        List<UUID> ids = request.getIds();
        if (ids == null || ids.isEmpty()) {
            return BulkUpdateTenantsResponse.builder().success(true).affected(0).build();
        }

        int affected = 0;
        if ("activate".equalsIgnoreCase(action)) {
            affected = entityManager.createQuery(
                    "UPDATE Tenant t SET t.active = true, t.updatedAt = :now WHERE t.id IN :ids")
                    .setParameter("now", LocalDateTime.now())
                    .setParameter("ids", ids)
                    .executeUpdate();
        } else if ("deactivate".equalsIgnoreCase(action)) {
            affected = entityManager.createQuery(
                    "UPDATE Tenant t SET t.active = false, t.updatedAt = :now WHERE t.id IN :ids")
                    .setParameter("now", LocalDateTime.now())
                    .setParameter("ids", ids)
                    .executeUpdate();
        } else if ("change_plan".equalsIgnoreCase(action) && request.getPlanId() != null) {
            affected = entityManager.createQuery(
                    "UPDATE Tenant t SET t.planId = :planId, t.updatedAt = :now WHERE t.id IN :ids")
                    .setParameter("planId", request.getPlanId())
                    .setParameter("now", LocalDateTime.now())
                    .setParameter("ids", ids)
                    .executeUpdate();
        }

        // Registrar no log de auditoria
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("action", action);
        details.put("tenantIds", ids.stream().map(UUID::toString).collect(Collectors.toList()));
        if (request.getPlanId() != null) {
            details.put("planId", request.getPlanId().toString());
        }

        auditLogService.log(
                null,
                getCurrentUserId(),
                getCurrentUserEmail(),
                "bulk_update",
                "tenant",
                null,
                "Bulk update tenants",
                serializeDetails(details),
                getCurrentIpAddress()
        );

        return BulkUpdateTenantsResponse.builder()
                .success(true)
                .affected(affected)
                .build();
    }

    /**
     * Verifica a disponibilidade de um slug.
     */
    public CheckSlugResponse checkSlug(String slug) {
        boolean available = tenantRepository.findBySlug(slug).isEmpty();
        return CheckSlugResponse.builder()
                .slug(slug)
                .available(available)
                .build();
    }

    // ===== Helpers de contexto de auditoria =====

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
            log.warn("Falha ao serializar details de auditoria: {}", e.getMessage());
            return details.toString();
        }
    }
}
