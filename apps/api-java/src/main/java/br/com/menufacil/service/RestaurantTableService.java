package br.com.menufacil.service;

import br.com.menufacil.converter.RestaurantTableConverter;
import br.com.menufacil.converter.TableSessionConverter;
import br.com.menufacil.domain.models.Order;
import br.com.menufacil.domain.models.OrderItem;
import br.com.menufacil.domain.models.RestaurantTable;
import br.com.menufacil.domain.models.TableSession;
import br.com.menufacil.domain.models.Tenant;
import br.com.menufacil.dto.CreateRestaurantTableRequest;
import br.com.menufacil.dto.RestaurantTableResponse;
import br.com.menufacil.dto.SessionBillResponse;
import br.com.menufacil.dto.SplitConsumptionRequest;
import br.com.menufacil.dto.SplitConsumptionResponse;
import br.com.menufacil.dto.SplitEqualRequest;
import br.com.menufacil.dto.SplitEqualResponse;
import br.com.menufacil.dto.TableQrCodeResponse;
import br.com.menufacil.dto.TableSessionResponse;
import br.com.menufacil.dto.TransferTableRequest;
import br.com.menufacil.dto.UpdateTableStatusRequest;
import br.com.menufacil.repository.OrderRepository;
import br.com.menufacil.repository.RestaurantTableRepository;
import br.com.menufacil.repository.TableSessionRepository;
import br.com.menufacil.repository.TenantRepository;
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
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RestaurantTableService {

    private static final BigDecimal SERVICE_CHARGE_RATE = new BigDecimal("0.10");
    private static final String DEFAULT_PUBLIC_BASE_URL = "https://app.menufacil.com";

    private final RestaurantTableRepository tableRepository;
    private final TableSessionRepository sessionRepository;
    private final OrderRepository orderRepository;
    private final TenantRepository tenantRepository;
    private final RestaurantTableConverter tableConverter;
    private final TableSessionConverter sessionConverter;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // ---- Tables ----

    public List<RestaurantTableResponse> findAllByTenant(UUID tenantId) {
        return tableRepository.findByTenantIdOrderBySortOrderAsc(tenantId).stream()
                .map(tableConverter::toResponse)
                .toList();
    }

    public RestaurantTableResponse findById(UUID id, UUID tenantId) {
        RestaurantTable entity = tableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Mesa não encontrada"));
        validateTenant(entity, tenantId);
        return tableConverter.toResponse(entity);
    }

    @Transactional
    public RestaurantTableResponse create(UUID tenantId, CreateRestaurantTableRequest request) {
        tableRepository.findByNumberAndTenantId(request.getNumber(), tenantId)
                .ifPresent(t -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Já existe uma mesa com este número");
                });

        RestaurantTable entity = tableConverter.toEntity(request);
        entity.setTenantId(tenantId);
        if (entity.getStatus() == null) {
            entity.setStatus("available");
        }
        entity = tableRepository.save(entity);
        log.info("Mesa criada: {} no tenant {}", entity.getNumber(), tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("number", entity.getNumber());
            details.put("status", entity.getStatus());
            auditLogService.log(
                    entity.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "create",
                    "restaurant_table",
                    entity.getId(),
                    String.valueOf(entity.getNumber()),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de restaurant_table create: {}", e.getMessage());
        }

        return tableConverter.toResponse(entity);
    }

    @Transactional
    public RestaurantTableResponse update(UUID id, UUID tenantId, CreateRestaurantTableRequest request) {
        RestaurantTable entity = tableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Mesa não encontrada"));
        validateTenant(entity, tenantId);

        int oldNumber = entity.getNumber();
        String oldStatus = entity.getStatus();

        tableConverter.updateFromRequest(request, entity);
        entity = tableRepository.save(entity);
        log.info("Mesa atualizada: {} no tenant {}", entity.getNumber(), tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("oldNumber", oldNumber);
            details.put("newNumber", entity.getNumber());
            details.put("oldStatus", oldStatus);
            details.put("newStatus", entity.getStatus());
            auditLogService.log(
                    entity.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "update",
                    "restaurant_table",
                    entity.getId(),
                    String.valueOf(entity.getNumber()),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de restaurant_table update: {}", e.getMessage());
        }

        return tableConverter.toResponse(entity);
    }

    @Transactional
    public void delete(UUID id, UUID tenantId) {
        RestaurantTable entity = tableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Mesa não encontrada"));
        validateTenant(entity, tenantId);

        UUID entityId = entity.getId();
        UUID entityTenantId = entity.getTenantId();
        String entityName = String.valueOf(entity.getNumber());

        tableRepository.delete(entity);
        log.info("Mesa removida: {} no tenant {}", id, tenantId);

        try {
            auditLogService.log(
                    entityTenantId,
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "delete",
                    "restaurant_table",
                    entityId,
                    entityName,
                    null,
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de restaurant_table delete: {}", e.getMessage());
        }
    }

    // ---- Sessions ----

    public List<TableSessionResponse> findSessionsByTable(UUID tableId, UUID tenantId) {
        return sessionRepository.findByTableIdAndTenantId(tableId, tenantId).stream()
                .map(sessionConverter::toResponse)
                .toList();
    }

    @Transactional
    public TableSessionResponse openSession(UUID tableId, UUID tenantId) {
        tableRepository.findById(tableId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Mesa não encontrada"));

        sessionRepository.findByTableIdAndTenantIdAndStatus(tableId, tenantId, "open")
                .ifPresent(s -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Já existe uma sessão aberta para esta mesa");
                });

        TableSession session = new TableSession();
        session.setTableId(tableId);
        session.setTenantId(tenantId);
        session.setStatus("open");
        session.setOpenedAt(LocalDateTime.now());
        session = sessionRepository.save(session);

        // Atualizar status da mesa para occupied
        RestaurantTable table = tableRepository.findById(tableId).orElseThrow();
        table.setStatus("occupied");
        tableRepository.save(table);

        log.info("Sessão aberta para mesa {} no tenant {}", tableId, tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("tableId", tableId.toString());
            details.put("tableNumber", table.getNumber());
            details.put("openedAt", session.getOpenedAt() != null ? session.getOpenedAt().toString() : null);
            auditLogService.log(
                    session.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "open",
                    "table_session",
                    session.getId(),
                    String.valueOf(table.getNumber()),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de table_session open: {}", e.getMessage());
        }

        return sessionConverter.toResponse(session);
    }

    @Transactional
    public TableSessionResponse closeSession(UUID sessionId, UUID tenantId) {
        TableSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Sessão não encontrada"));

        if (!session.getTenantId().equals(tenantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }

        if ("closed".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sessão já está fechada");
        }

        session.setStatus("closed");
        session.setClosedAt(LocalDateTime.now());
        session = sessionRepository.save(session);

        // Atualizar status da mesa para available
        RestaurantTable table = tableRepository.findById(session.getTableId()).orElseThrow();
        table.setStatus("available");
        tableRepository.save(table);

        log.info("Sessão fechada para mesa {} no tenant {}", session.getTableId(), tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("tableId", session.getTableId() != null ? session.getTableId().toString() : null);
            details.put("tableNumber", table.getNumber());
            details.put("openedAt", session.getOpenedAt() != null ? session.getOpenedAt().toString() : null);
            details.put("closedAt", session.getClosedAt() != null ? session.getClosedAt().toString() : null);
            auditLogService.log(
                    session.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "close",
                    "table_session",
                    session.getId(),
                    String.valueOf(table.getNumber()),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de table_session close: {}", e.getMessage());
        }

        return sessionConverter.toResponse(session);
    }

    // ---- Waiter app: sessao ativa, conta, splits, transferencia ----

    /**
     * Busca a sessao atualmente aberta de uma mesa. 404 se nao houver.
     */
    public TableSessionResponse findActiveSessionByTable(UUID tableId, UUID tenantId) {
        // valida que a mesa pertence ao tenant
        RestaurantTable table = tableRepository.findById(tableId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mesa nao encontrada"));
        validateTenant(table, tenantId);

        TableSession session = sessionRepository.findByTableIdAndTenantIdAndStatus(tableId, tenantId, "open")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mesa sem sessao ativa"));
        return sessionConverter.toResponse(session);
    }

    /**
     * Calcula a conta consolidada de uma sessao: soma de todos os order items
     * de pedidos (nao cancelados) feitos na mesa entre openedAt e closedAt
     * (ou agora, se a sessao ainda esta aberta). Inclui sempre a taxa de servico
     * de 10% — frontend decide se exibe/cobra.
     */
    public SessionBillResponse calculateBill(UUID sessionId, UUID tenantId) {
        TableSession session = loadSessionForTenant(sessionId, tenantId);
        List<Order> orders = loadOrdersForSession(session);

        BigDecimal subtotal = BigDecimal.ZERO;
        int itemCount = 0;
        for (Order order : orders) {
            for (OrderItem item : order.getItems()) {
                BigDecimal itemTotal = item.getUnitPrice()
                        .multiply(BigDecimal.valueOf(item.getQuantity()));
                subtotal = subtotal.add(itemTotal);
                itemCount += item.getQuantity();
            }
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal serviceCharge = subtotal.multiply(SERVICE_CHARGE_RATE)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(serviceCharge);

        return SessionBillResponse.builder()
                .sessionId(session.getId().toString())
                .tableId(session.getTableId().toString())
                .subtotal(subtotal)
                .serviceCharge(serviceCharge)
                .total(total)
                .itemCount(itemCount)
                .orderCount(orders.size())
                .build();
    }

    /**
     * Divisao igualitaria — NAO persiste, apenas calcula.
     */
    public SplitEqualResponse splitEqual(UUID sessionId, UUID tenantId, SplitEqualRequest request) {
        if (request.getPeople() == null || request.getPeople() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Numero de pessoas deve ser maior ou igual a 1");
        }
        SessionBillResponse bill = calculateBill(sessionId, tenantId);
        BigDecimal perPerson = bill.getTotal()
                .divide(BigDecimal.valueOf(request.getPeople()), 2, RoundingMode.HALF_UP);

        return SplitEqualResponse.builder()
                .perPerson(perPerson)
                .total(bill.getTotal())
                .people(request.getPeople())
                .build();
    }

    /**
     * Divisao por consumo — para cada assignment, soma o subtotal dos itens
     * indicados. NAO persiste; valida que cada orderItemId pertence a sessao.
     */
    public List<SplitConsumptionResponse> splitByConsumption(UUID sessionId, UUID tenantId,
                                                              SplitConsumptionRequest request) {
        TableSession session = loadSessionForTenant(sessionId, tenantId);
        List<Order> orders = loadOrdersForSession(session);

        // indexa items da sessao por id para validacao + lookup O(1)
        Map<UUID, OrderItem> sessionItems = new HashMap<>();
        for (Order order : orders) {
            for (OrderItem item : order.getItems()) {
                sessionItems.put(item.getId(), item);
            }
        }

        List<SplitConsumptionResponse> result = new ArrayList<>();
        for (SplitConsumptionRequest.Assignment assignment : request.getAssignments()) {
            if (assignment.getPersonLabel() == null || assignment.getPersonLabel().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Label da pessoa nao pode ser vazio");
            }
            BigDecimal subtotal = BigDecimal.ZERO;
            for (UUID itemId : assignment.getOrderItemIds()) {
                OrderItem item = sessionItems.get(itemId);
                if (item == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Item " + itemId + " nao pertence a esta sessao");
                }
                subtotal = subtotal.add(
                        item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            }
            result.add(SplitConsumptionResponse.builder()
                    .personLabel(assignment.getPersonLabel())
                    .subtotal(subtotal.setScale(2, RoundingMode.HALF_UP))
                    .build());
        }
        return result;
    }

    /**
     * Transfere a sessao para outra mesa. Atualiza status de ambas:
     * mesa origem -> available, mesa destino -> occupied.
     */
    @Transactional
    public TableSessionResponse transferSession(UUID sessionId, UUID tenantId,
                                                 TransferTableRequest request) {
        if (request.getTargetTableId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "ID da mesa de destino e obrigatorio");
        }

        TableSession session = loadSessionForTenant(sessionId, tenantId);
        if (!"open".equals(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Sessao precisa estar aberta para ser transferida");
        }

        UUID sourceTableId = session.getTableId();
        UUID targetTableId = request.getTargetTableId();

        if (sourceTableId.equals(targetTableId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Mesa de destino e a mesma de origem");
        }

        RestaurantTable sourceTable = tableRepository.findById(sourceTableId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mesa de origem nao encontrada"));
        validateTenant(sourceTable, tenantId);

        RestaurantTable targetTable = tableRepository.findById(targetTableId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mesa de destino nao encontrada"));
        validateTenant(targetTable, tenantId);

        // mesa destino nao pode ter sessao aberta
        sessionRepository.findByTableIdAndTenantIdAndStatus(targetTableId, tenantId, "open")
                .ifPresent(s -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Mesa de destino ja possui uma sessao aberta");
                });

        session.setTableId(targetTableId);
        sessionRepository.save(session);

        sourceTable.setStatus("available");
        targetTable.setStatus("occupied");
        tableRepository.save(sourceTable);
        tableRepository.save(targetTable);

        log.info("Sessao {} transferida da mesa {} para a mesa {} (tenant {})",
                sessionId, sourceTable.getNumber(), targetTable.getNumber(), tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("sourceTableId", sourceTableId.toString());
            details.put("sourceTableNumber", sourceTable.getNumber());
            details.put("targetTableId", targetTableId.toString());
            details.put("targetTableNumber", targetTable.getNumber());
            auditLogService.log(
                    session.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "transfer",
                    "table_session",
                    session.getId(),
                    String.valueOf(targetTable.getNumber()),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de table_session transfer: {}", e.getMessage());
        }

        return sessionConverter.toResponse(session);
    }

    /**
     * Gera URL publica do QR code da mesa. PNG base64 fica null enquanto
     * a lib zxing nao for adicionada ao pom.xml (TODO).
     */
    public TableQrCodeResponse generateQrCode(UUID tableId, UUID tenantId) {
        RestaurantTable table = tableRepository.findById(tableId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mesa nao encontrada"));
        validateTenant(table, tenantId);

        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tenant nao encontrado"));

        String url = DEFAULT_PUBLIC_BASE_URL + "/t/" + tenant.getSlug() + "/" + table.getNumber();

        // TODO: adicionar com.google.zxing:core + javase ao pom.xml e gerar PNG 256x256 base64.
        // Por enquanto o frontend deve gerar o QR a partir da URL.
        return TableQrCodeResponse.builder()
                .url(url)
                .qrCodeBase64(null)
                .build();
    }

    /**
     * Atualiza o status de uma mesa. Aceita AVAILABLE, OCCUPIED, RESERVED, CLEANING
     * (case-insensitive, persiste em lowercase).
     */
    @Transactional
    public RestaurantTableResponse updateStatus(UUID id, UUID tenantId, UpdateTableStatusRequest request) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mesa nao encontrada"));
        validateTenant(table, tenantId);

        String normalized = request.getStatus().trim().toLowerCase();
        if (!normalized.equals("available") && !normalized.equals("occupied")
                && !normalized.equals("reserved") && !normalized.equals("cleaning")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status invalido. Use: AVAILABLE, OCCUPIED, RESERVED ou CLEANING");
        }

        String oldStatus = table.getStatus();
        table.setStatus(normalized);
        table = tableRepository.save(table);
        log.info("Status da mesa {} atualizado de {} para {} (tenant {})",
                table.getNumber(), oldStatus, normalized, tenantId);

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("oldStatus", oldStatus);
            details.put("newStatus", normalized);
            auditLogService.log(
                    table.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "update_status",
                    "restaurant_table",
                    table.getId(),
                    String.valueOf(table.getNumber()),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de restaurant_table update_status: {}", e.getMessage());
        }

        return tableConverter.toResponse(table);
    }

    // ---- helpers (waiter app) ----

    private TableSession loadSessionForTenant(UUID sessionId, UUID tenantId) {
        TableSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sessao nao encontrada"));
        if (session.getTenantId() == null || !session.getTenantId().equals(tenantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }
        return session;
    }

    /**
     * Carrega pedidos nao cancelados feitos na mesa entre openedAt e closedAt
     * (ou ate agora, se a sessao continua aberta).
     */
    private List<Order> loadOrdersForSession(TableSession session) {
        LocalDateTime openedAt = session.getOpenedAt();
        LocalDateTime closedAt = session.getClosedAt();

        List<Order> orders;
        if (closedAt == null) {
            orders = orderRepository.findByTableIdAndCreatedAtAfter(session.getTableId(), openedAt);
        } else {
            orders = orderRepository.findByTableIdAndCreatedAtBetween(session.getTableId(), openedAt, closedAt);
        }
        // tira cancelados da conta
        return orders.stream()
                .filter(o -> o.getStatus() == null
                        || !o.getStatus().name().equals("cancelled"))
                .toList();
    }

    private void validateTenant(RestaurantTable entity, UUID tenantId) {
        if (!entity.getTenantId().equals(tenantId)) {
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
}
