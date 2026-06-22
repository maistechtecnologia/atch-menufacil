package br.com.menufacil.service;

import br.com.menufacil.config.observability.MetricsService;
import br.com.menufacil.converter.OrderConverter;
import br.com.menufacil.domain.enums.OrderStatus;
import br.com.menufacil.domain.enums.OrderType;
import br.com.menufacil.domain.enums.PaymentMethod;
import br.com.menufacil.domain.models.Customer;
import br.com.menufacil.domain.models.DeliveryPerson;
import br.com.menufacil.domain.models.Order;
import br.com.menufacil.domain.models.OrderItem;
import br.com.menufacil.domain.models.Product;
import br.com.menufacil.dto.AssignDeliveryPersonRequest;
import br.com.menufacil.dto.CancelOrderRequest;
import br.com.menufacil.dto.CreateNotificationRequest;
import br.com.menufacil.dto.CreateOrderRequest;
import br.com.menufacil.dto.OrderResponse;
import br.com.menufacil.dto.UpdateOrderStatusRequest;
import br.com.menufacil.dto.OrderPerformanceStatsResponse;
import br.com.menufacil.repository.CustomerRepository;
import br.com.menufacil.repository.DeliveryPersonRepository;
import br.com.menufacil.repository.OrderRepository;
import br.com.menufacil.repository.ProductRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import io.opentelemetry.instrumentation.annotations.SpanAttribute;
import io.opentelemetry.instrumentation.annotations.WithSpan;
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
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final DeliveryPersonRepository deliveryPersonRepository;
    private final OrderConverter orderConverter;
    private final WebSocketService webSocketService;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private final MetricsService metricsService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Transições de status válidas
     */
    private static final Map<OrderStatus, Set<OrderStatus>> VALID_TRANSITIONS = Map.of(
            OrderStatus.pending, Set.of(OrderStatus.confirmed, OrderStatus.cancelled),
            OrderStatus.confirmed, Set.of(OrderStatus.preparing, OrderStatus.cancelled),
            OrderStatus.preparing, Set.of(OrderStatus.ready, OrderStatus.cancelled),
            OrderStatus.ready, Set.of(OrderStatus.out_for_delivery, OrderStatus.picked_up, OrderStatus.served, OrderStatus.cancelled),
            OrderStatus.out_for_delivery, Set.of(OrderStatus.delivered, OrderStatus.cancelled),
            OrderStatus.delivered, Set.of(),
            OrderStatus.picked_up, Set.of(),
            OrderStatus.served, Set.of(),
            OrderStatus.cancelled, Set.of()
    );

    public List<OrderResponse> findByTenant(UUID tenantId) {
        return orderRepository.findByTenantIdOrderByCreatedAtDesc(tenantId).stream()
                .map(orderConverter::toResponse)
                .toList();
    }

    public List<OrderResponse> findByCustomer(UUID tenantId, UUID customerId) {
        return orderRepository.findByTenantIdAndCustomerIdOrderByCreatedAtDesc(tenantId, customerId).stream()
                .map(orderConverter::toResponse)
                .toList();
    }

    /**
     * Atualiza varios pedidos pra um status alvo. Quando o status nao e valido
     * para uma transicao de um dos pedidos, registra em {@code errors} e segue.
     */
    @Transactional
    public br.com.menufacil.dto.BulkOrderStatusResponse bulkUpdateStatus(
            UUID tenantId, br.com.menufacil.dto.BulkOrderStatusRequest request) {
        OrderStatus target = resolveBulkTargetStatus(request);

        List<Order> orders = orderRepository.findByTenantIdAndIdIn(tenantId, request.getIds());
        int affected = 0;
        List<String> errors = new ArrayList<>();

        for (Order order : orders) {
            try {
                if (!VALID_TRANSITIONS.getOrDefault(order.getStatus(), Set.of()).contains(target)) {
                    errors.add(order.getId() + ": transicao "
                            + order.getStatus() + " -> " + target + " invalida");
                    continue;
                }
                order.setStatus(target);
                affected++;
            } catch (RuntimeException ex) {
                errors.add(order.getId() + ": " + ex.getMessage());
            }
        }
        orderRepository.saveAll(orders);
        log.info("BulkOrderStatus: {} pedidos -> {} (tenant {}, erros {})",
                affected, target, tenantId, errors.size());

        return br.com.menufacil.dto.BulkOrderStatusResponse.builder()
                .affected(affected).errors(errors).build();
    }

    private OrderStatus resolveBulkTargetStatus(br.com.menufacil.dto.BulkOrderStatusRequest request) {
        String action = request.getAction();
        if (action != null && !action.isBlank() && !"set_status".equals(action)) {
            try {
                return OrderStatus.valueOf(action);
            } catch (IllegalArgumentException ignored) {
                // cai pro status
            }
        }
        if (request.getStatus() == null || request.getStatus().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "status ou action valida e obrigatorio");
        }
        try {
            return OrderStatus.valueOf(request.getStatus());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status invalido: " + request.getStatus());
        }
    }

    /**
     * Stats do dashboard de pedidos. Retorna shape esperado pelo frontend (Reports.tsx)
     * com agregacoes basicas — totais por status/pagamento, daily breakdown, top products.
     * Implementacao minima viavel; refatorar pra queries agregadas SQL quando necessario.
     */
    public Map<String, Object> getDashboardData(UUID tenantId,
                                                LocalDateTime since,
                                                LocalDateTime until) {
        List<Order> orders = orderRepository.findByTenantIdAndCreatedAtBetween(tenantId, since, until);

        BigDecimal totalRevenue = orders.stream()
                .map(o -> o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long cancelled = orders.stream().filter(o -> o.getStatus() == OrderStatus.cancelled).count();
        long delivered = orders.stream().filter(o -> o.getStatus() == OrderStatus.delivered).count();
        BigDecimal totalDeliveryFee = orders.stream()
                .map(o -> o.getDeliveryFee() != null ? o.getDeliveryFee() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDiscount = orders.stream()
                .map(o -> o.getDiscount() != null ? o.getDiscount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> totals = new LinkedHashMap<>();
        totals.put("totalRevenue", totalRevenue);
        totals.put("totalOrders", orders.size());
        totals.put("cancelledOrders", cancelled);
        totals.put("deliveredOrders", delivered);
        totals.put("totalDeliveryFee", totalDeliveryFee);
        totals.put("totalDiscount", totalDiscount);

        // byStatus: agrupar contagem e receita por status
        Map<OrderStatus, Long> byStatusCount = new LinkedHashMap<>();
        Map<OrderStatus, BigDecimal> byStatusRevenue = new LinkedHashMap<>();
        for (Order o : orders) {
            byStatusCount.merge(o.getStatus(), 1L, Long::sum);
            byStatusRevenue.merge(o.getStatus(),
                    o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO,
                    BigDecimal::add);
        }
        List<Map<String, Object>> byStatusList = byStatusCount.entrySet().stream()
                .map(e -> mapOf("status", e.getKey().name(), "count", e.getValue(),
                        "revenue", byStatusRevenue.getOrDefault(e.getKey(), BigDecimal.ZERO)))
                .toList();

        // byPaymentMethod: agrupar contagem e receita por metodo de pagamento
        Map<PaymentMethod, Long> byPaymentCount = new LinkedHashMap<>();
        Map<PaymentMethod, BigDecimal> byPaymentRevenue = new LinkedHashMap<>();
        for (Order o : orders) {
            if (o.getPaymentMethod() != null) {
                byPaymentCount.merge(o.getPaymentMethod(), 1L, Long::sum);
                byPaymentRevenue.merge(o.getPaymentMethod(),
                        o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO,
                        BigDecimal::add);
            }
        }
        List<Map<String, Object>> byPaymentList = byPaymentCount.entrySet().stream()
                .map(e -> mapOf("method", e.getKey().name(), "count", e.getValue(),
                        "revenue", byPaymentRevenue.getOrDefault(e.getKey(), BigDecimal.ZERO)))
                .toList();

        // Daily breakdown (por dia)
        Map<String, BigDecimal> dailyRevenue = new TreeMap<>();
        Map<String, Long> dailyOrders = new TreeMap<>();
        for (Order o : orders) {
            String day = o.getCreatedAt().toLocalDate().toString();
            dailyRevenue.merge(day, o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO, BigDecimal::add);
            dailyOrders.merge(day, 1L, Long::sum);
        }
        List<Map<String, Object>> daily = dailyRevenue.entrySet().stream()
                .map(e -> mapOf("date", e.getKey(),
                        "revenue", e.getValue(),
                        "orders", dailyOrders.getOrDefault(e.getKey(), 0L)))
                .toList();

        // Top products + delivery persons: stubs vazios (precisariam de join com order_items)
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("totals", totals);
        response.put("daily", daily);
        response.put("byStatus", byStatusList);
        response.put("byPaymentMethod", byPaymentList);
        response.put("topProducts", List.of());
        response.put("deliveryPersons", List.of());
        return response;
    }

    /**
     * Stats avancados pro Dashboard.tsx: revenue/orderCount/avgTicket/cancelRate
     * + comparisons (vs periodo anterior) + ordersPerDay/Hour + topProducts.
     */
    public Map<String, Object> getAdvancedStats(UUID tenantId, String range) {
        int days = parseRangeDays(range);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime from = now.minusDays(days);
        LocalDateTime previousFrom = from.minusDays(days);

        List<Order> current = orderRepository.findByTenantIdAndCreatedAtBetween(tenantId, from, now);
        List<Order> previous = orderRepository.findByTenantIdAndCreatedAtBetween(tenantId, previousFrom, from);

        BigDecimal revenue = sumTotal(current);
        BigDecimal previousRevenue = sumTotal(previous);
        long orderCount = current.size();
        long previousOrderCount = previous.size();
        BigDecimal avgTicket = orderCount > 0
                ? revenue.divide(BigDecimal.valueOf(orderCount), 2, java.math.RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        BigDecimal previousAvgTicket = previousOrderCount > 0
                ? previousRevenue.divide(BigDecimal.valueOf(previousOrderCount), 2, java.math.RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        long cancelled = current.stream().filter(o -> o.getStatus() == OrderStatus.cancelled).count();
        double cancelRate = orderCount > 0 ? (cancelled * 100.0) / orderCount : 0;
        long previousCancelled = previous.stream().filter(o -> o.getStatus() == OrderStatus.cancelled).count();
        double previousCancelRate = previousOrderCount > 0 ? (previousCancelled * 100.0) / previousOrderCount : 0;

        Map<String, Long> perDay = new TreeMap<>();
        Map<Integer, Long> perHour = new TreeMap<>();
        for (Order o : current) {
            perDay.merge(o.getCreatedAt().toLocalDate().toString(), 1L, Long::sum);
            perHour.merge(o.getCreatedAt().getHour(), 1L, Long::sum);
        }
        List<Map<String, Object>> ordersPerDay = perDay.entrySet().stream()
                .map(e -> mapOf("date", e.getKey(), "count", e.getValue())).toList();
        List<Map<String, Object>> ordersByHour = perHour.entrySet().stream()
                .map(e -> mapOf("hour", e.getKey(), "count", e.getValue())).toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("revenue", revenue);
        response.put("orderCount", orderCount);
        response.put("avgTicket", avgTicket);
        response.put("cancelRate", round2(cancelRate));
        response.put("revenueComparison", percentChange(previousRevenue, revenue));
        response.put("orderCountComparison", percentChange(BigDecimal.valueOf(previousOrderCount), BigDecimal.valueOf(orderCount)));
        response.put("avgTicketComparison", percentChange(previousAvgTicket, avgTicket));
        response.put("cancelRateComparison", round2(cancelRate - previousCancelRate));
        response.put("ordersPerDay", ordersPerDay);
        response.put("ordersByHour", ordersByHour);
        response.put("topProducts", List.of()); // stub — requer join com order_items
        return response;
    }

    private static int parseRangeDays(String range) {
        if (range == null || range.isBlank()) return 7;
        try {
            // Aceita "7", "7d", "30d"
            return Integer.parseInt(range.replace("d", "").trim());
        } catch (NumberFormatException ex) {
            return 7;
        }
    }

    private static BigDecimal sumTotal(List<Order> orders) {
        return orders.stream()
                .map(o -> o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static double percentChange(BigDecimal previous, BigDecimal current) {
        if (previous == null || previous.compareTo(BigDecimal.ZERO) == 0) {
            return current != null && current.compareTo(BigDecimal.ZERO) > 0 ? 100.0 : 0.0;
        }
        return round2(current.subtract(previous).multiply(BigDecimal.valueOf(100))
                .divide(previous, 2, java.math.RoundingMode.HALF_UP).doubleValue());
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private static Map<String, Object> mapOf(Object... keysValues) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i + 1 < keysValues.length; i += 2) {
            m.put(keysValues[i].toString(), keysValues[i + 1]);
        }
        return m;
    }

    public OrderResponse findById(UUID id, UUID tenantId) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Pedido não encontrado"));

        validateTenant(order, tenantId);
        return orderConverter.toResponse(order);
    }

    @Transactional
    @WithSpan("order.create")
    public OrderResponse create(@SpanAttribute("tenant.id") UUID tenantId, CreateOrderRequest request) {
        Order order = new Order();
        order.setTenantId(tenantId);
        order.setStatus(OrderStatus.pending);
        order.setOrderType(parseOrderType(request.getOrderType()));
        order.setNotes(request.getNotes());
        order.setCustomerName(request.getCustomerName());
        order.setDeliveryFee(request.getDeliveryFee() != null ? request.getDeliveryFee() : BigDecimal.ZERO);
        order.setChangeFor(request.getChangeFor());
        order.setAddressSnapshot(request.getDeliveryAddress());

        if (request.getPaymentMethod() != null) {
            order.setPaymentMethod(parsePaymentMethod(request.getPaymentMethod()));
        }
        order.setPaymentStatus("pending");

        if (request.getCustomerId() != null) {
            order.setCustomerId(UUID.fromString(request.getCustomerId()));
        }

        if (request.getTableId() != null) {
            order.setTableId(UUID.fromString(request.getTableId()));
        }

        // Gerar número do pedido (contar pedidos do tenant + 1)
        long count = orderRepository.countByTenantIdAndStatus(tenantId, null);
        // Simplificação: usar contagem total como base
        order.setOrderNumber((int) (orderRepository.findByTenantIdOrderByCreatedAtDesc(tenantId).size() + 1));

        // Processar itens
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CreateOrderRequest.OrderItemRequest itemReq : request.getItems()) {
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setQuantity(itemReq.getQuantity());
            item.setNotes(itemReq.getNotes());

            if (itemReq.getProductId() != null) {
                UUID productId = UUID.fromString(itemReq.getProductId());
                item.setProductId(productId);

                // Buscar nome e preço do produto se não informados
                Product product = productRepository.findById(productId).orElse(null);
                if (product != null) {
                    item.setProductName(itemReq.getProductName() != null ? itemReq.getProductName() : product.getName());
                    item.setUnitPrice(itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getBasePrice());
                } else {
                    item.setProductName(itemReq.getProductName() != null ? itemReq.getProductName() : "Produto removido");
                    item.setUnitPrice(itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.ZERO);
                }
            } else {
                item.setProductName(itemReq.getProductName() != null ? itemReq.getProductName() : "Item avulso");
                item.setUnitPrice(itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : BigDecimal.ZERO);
            }

            if (itemReq.getVariationId() != null) {
                item.setVariationId(UUID.fromString(itemReq.getVariationId()));
            }
            item.setVariationName(itemReq.getVariationName());

            subtotal = subtotal.add(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            order.getItems().add(item);
        }

        order.setSubtotal(subtotal);
        order.setDiscount(BigDecimal.ZERO);
        order.setTotal(subtotal.add(order.getDeliveryFee()).subtract(order.getDiscount()));

        order = orderRepository.save(order);
        metricsService.incrementOrderCreated(
                order.getOrderType() != null ? order.getOrderType().name() : null,
                order.getPaymentMethod() != null ? order.getPaymentMethod().name() : null);
        log.info("Pedido #{} criado no tenant {}", order.getOrderNumber(), tenantId);

        // Notificar via WebSocket
        webSocketService.notifyNewOrder(tenantId, order.getId(), order.getOrderNumber());

        // Notificar customer via WhatsApp: pedido criado
        String phone = resolveCustomerPhone(order, tenantId);
        if (phone != null) {
            String msg = String.format(
                    "Olá! Seu pedido #%d foi confirmado com sucesso. Em breve você receberá atualizações sobre o preparo.",
                    order.getOrderNumber());
            agendarNotificacao(tenantId, "whatsapp", phone, msg, order.getId());
        }

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("total", order.getTotal() != null ? order.getTotal().toPlainString() : null);
            details.put("itemCount", order.getItems().size());
            details.put("customerId", order.getCustomerId() != null ? order.getCustomerId().toString() : null);
            details.put("orderNumber", order.getOrderNumber());
            details.put("orderType", order.getOrderType() != null ? order.getOrderType().name() : null);
            auditLogService.log(
                    order.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "create",
                    "order",
                    order.getId(),
                    order.getId().toString(),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de criação de pedido: {}", e.getMessage());
        }

        return orderConverter.toResponse(order);
    }

    @Transactional
    public OrderResponse updateStatus(UUID id, UUID tenantId, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Pedido não encontrado"));

        validateTenant(order, tenantId);

        OrderStatus newStatus;
        try {
            newStatus = OrderStatus.valueOf(request.getStatus());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status inválido: " + request.getStatus());
        }

        // Validar transição de status
        Set<OrderStatus> allowedStatuses = VALID_TRANSITIONS.getOrDefault(order.getStatus(), Set.of());
        if (!allowedStatuses.contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    String.format("Transição de status inválida: %s -> %s", order.getStatus(), newStatus));
        }

        OrderStatus oldStatus = order.getStatus();
        order.setStatus(newStatus);

        // Marcar delivered_at quando entregue
        if (newStatus == OrderStatus.delivered || newStatus == OrderStatus.picked_up || newStatus == OrderStatus.served) {
            order.setDeliveredAt(LocalDateTime.now());
        }

        order = orderRepository.save(order);
        log.info("Pedido #{} status atualizado para {} no tenant {}", order.getOrderNumber(), newStatus, tenantId);

        // Notificar via WebSocket
        webSocketService.notifyOrderUpdate(tenantId, order.getId(), newStatus.name());

        // Notificar customer via WhatsApp sobre a mudança de status
        String phoneUpd = resolveCustomerPhone(order, tenantId);
        if (phoneUpd != null) {
            String msg = buildStatusChangeMessage(order.getOrderNumber(), newStatus, null);
            if (msg != null) {
                agendarNotificacao(tenantId, "whatsapp", phoneUpd, msg, order.getId());
            }
        }

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("oldStatus", oldStatus != null ? oldStatus.name() : null);
            details.put("newStatus", newStatus.name());
            details.put("orderNumber", order.getOrderNumber());
            String action = newStatus == OrderStatus.cancelled ? "cancel" : "update_status";
            auditLogService.log(
                    order.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    action,
                    "order",
                    order.getId(),
                    order.getId().toString(),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de mudança de status do pedido: {}", e.getMessage());
        }

        return orderConverter.toResponse(order);
    }

    /**
     * Status nos quais o customer ainda pode cancelar o proprio pedido.
     * Apos {@code ready}/{@code out_for_delivery} o cancelamento exige intervencao admin.
     */
    private static final Set<OrderStatus> CUSTOMER_CANCELLABLE_STATUSES = Set.of(
            OrderStatus.pending, OrderStatus.confirmed, OrderStatus.preparing);

    /**
     * Cancelamento de pedido pelo proprio customer (storefront).
     *
     * Regras:
     * <ul>
     *   <li>O pedido precisa pertencer ao customer autenticado (mesmo {@code customerId}).</li>
     *   <li>Status atual precisa estar em {@link #CUSTOMER_CANCELLABLE_STATUSES}.</li>
     *   <li>Motivo opcional e persistido em {@code notes} (prefixado para nao perder anotacoes existentes).</li>
     * </ul>
     */
    @Transactional
    public OrderResponse cancelByCustomer(UUID orderId, UUID tenantId, UUID customerId, CancelOrderRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Pedido nao encontrado"));

        validateTenant(order, tenantId);

        if (order.getCustomerId() == null || !order.getCustomerId().equals(customerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Pedido nao pertence ao cliente autenticado");
        }

        if (!CUSTOMER_CANCELLABLE_STATUSES.contains(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Pedido nao pode mais ser cancelado pelo cliente no status atual: " + order.getStatus());
        }

        OrderStatus oldStatus = order.getStatus();
        order.setStatus(OrderStatus.cancelled);

        String reason = request != null ? request.getReason() : null;
        if (reason != null && !reason.isBlank()) {
            String existingNotes = order.getNotes();
            String cancelLine = "[Cancelado pelo cliente] " + reason.trim();
            order.setNotes(existingNotes == null || existingNotes.isBlank()
                    ? cancelLine
                    : existingNotes + "\n" + cancelLine);
        }

        order = orderRepository.save(order);
        log.info("Pedido #{} cancelado pelo customer {} no tenant {}",
                order.getOrderNumber(), customerId, tenantId);

        // Notificar admin via WebSocket
        webSocketService.notifyOrderUpdate(tenantId, order.getId(), OrderStatus.cancelled.name());

        // Notificar customer via WhatsApp confirmando cancelamento
        String phone = resolveCustomerPhone(order, tenantId);
        if (phone != null) {
            String msg = buildStatusChangeMessage(order.getOrderNumber(), OrderStatus.cancelled, reason);
            if (msg != null) {
                agendarNotificacao(tenantId, "whatsapp", phone, msg, order.getId());
            }
        }

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("oldStatus", oldStatus != null ? oldStatus.name() : null);
            details.put("newStatus", OrderStatus.cancelled.name());
            details.put("orderNumber", order.getOrderNumber());
            details.put("reason", reason);
            details.put("cancelledBy", "customer");
            auditLogService.log(
                    order.getTenantId(),
                    null,
                    null,
                    "cancel",
                    "order",
                    order.getId(),
                    order.getId().toString(),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de cancelamento pelo customer: {}", e.getMessage());
        }

        return orderConverter.toResponse(order);
    }

    /**
     * Atribui um entregador a um pedido (admin).
     *
     * <p>Decisao de negocio: se o pedido ainda nao saiu para entrega (estados
     * anteriores a {@code out_for_delivery}), avancamos automaticamente o status
     * para {@code out_for_delivery} ao atribuir o entregador. Isso reflete o
     * fluxo real do PDV — quando admin escolhe entregador, o pedido sai.
     * Pedidos ja entregues/cancelados nao podem receber entregador.
     */
    @Transactional
    public OrderResponse assignDeliveryPerson(UUID orderId, UUID tenantId, AssignDeliveryPersonRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Pedido nao encontrado"));

        validateTenant(order, tenantId);

        if (order.getStatus() == OrderStatus.delivered
                || order.getStatus() == OrderStatus.picked_up
                || order.getStatus() == OrderStatus.served
                || order.getStatus() == OrderStatus.cancelled) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Nao e possivel atribuir entregador a pedido no status: " + order.getStatus());
        }

        UUID deliveryPersonId = request.getDeliveryPersonId();
        DeliveryPerson deliveryPerson = deliveryPersonRepository.findById(deliveryPersonId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Entregador nao encontrado"));

        if (deliveryPerson.getTenantId() != null && !deliveryPerson.getTenantId().equals(tenantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Entregador nao pertence a este tenant");
        }

        OrderStatus oldStatus = order.getStatus();
        UUID oldDeliveryPersonId = order.getDeliveryPersonId();

        order.setDeliveryPersonId(deliveryPersonId);

        // Se o pedido ainda esta em estados anteriores ao out_for_delivery,
        // avancamos automaticamente — atribuir entregador implica que ele saiu.
        boolean advancedStatus = false;
        if (order.getStatus() == OrderStatus.pending
                || order.getStatus() == OrderStatus.confirmed
                || order.getStatus() == OrderStatus.preparing
                || order.getStatus() == OrderStatus.ready) {
            order.setStatus(OrderStatus.out_for_delivery);
            advancedStatus = true;
        }

        order = orderRepository.save(order);
        log.info("Pedido #{} atribuido ao entregador {} no tenant {} (status {} -> {})",
                order.getOrderNumber(), deliveryPersonId, tenantId, oldStatus, order.getStatus());

        if (advancedStatus) {
            webSocketService.notifyOrderUpdate(tenantId, order.getId(), order.getStatus().name());
        }

        // Notificar customer via WhatsApp se houve mudanca para out_for_delivery
        if (advancedStatus) {
            String phone = resolveCustomerPhone(order, tenantId);
            if (phone != null) {
                String msg = buildStatusChangeMessage(order.getOrderNumber(), OrderStatus.out_for_delivery, null);
                if (msg != null) {
                    agendarNotificacao(tenantId, "whatsapp", phone, msg, order.getId());
                }
            }
        }

        try {
            Map<String, Object> details = new HashMap<>();
            details.put("orderNumber", order.getOrderNumber());
            details.put("oldDeliveryPersonId", oldDeliveryPersonId != null ? oldDeliveryPersonId.toString() : null);
            details.put("newDeliveryPersonId", deliveryPersonId.toString());
            details.put("deliveryPersonName", deliveryPerson.getName());
            details.put("oldStatus", oldStatus != null ? oldStatus.name() : null);
            details.put("newStatus", order.getStatus().name());
            auditLogService.log(
                    order.getTenantId(),
                    getCurrentUserId(),
                    getCurrentUserEmail(),
                    "assign_delivery_person",
                    "order",
                    order.getId(),
                    order.getId().toString(),
                    serializeDetails(details),
                    getCurrentIpAddress()
            );
        } catch (Exception e) {
            log.warn("Falha ao registrar auditoria de atribuicao de entregador: {}", e.getMessage());
        }

        return orderConverter.toResponse(order);
    }

    private void validateTenant(Order order, UUID tenantId) {
        if (!order.getTenantId().equals(tenantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }
    }

    private OrderType parseOrderType(String type) {
        try {
            return OrderType.valueOf(type);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tipo de pedido inválido: " + type);
        }
    }

    private PaymentMethod parsePaymentMethod(String method) {
        try {
            return PaymentMethod.valueOf(method);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Método de pagamento inválido: " + method);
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
     * Resolve o telefone do customer (com DDI 55) para envio via WhatsApp.
     */
    private String resolveCustomerPhone(Order order, UUID tenantId) {
        if (order == null || order.getCustomerId() == null) return null;
        try {
            Customer customer = customerRepository.findById(order.getCustomerId()).orElse(null);
            if (customer == null) return null;
            return sanitizePhoneForWhatsApp(customer.getPhone());
        } catch (Exception e) {
            log.warn("Falha ao buscar customer para notificação: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Normaliza telefone: mantém apenas dígitos e adiciona DDI 55 se ausente.
     */
    private String sanitizePhoneForWhatsApp(String phone) {
        if (phone == null) return null;
        String digits = phone.replaceAll("\\D", "");
        if (digits.isBlank()) return null;
        if (!digits.startsWith("55")) {
            digits = "55" + digits;
        }
        return digits;
    }

    /**
     * Monta a mensagem de mudança de status. Retorna null para status que não notificam.
     */
    private String buildStatusChangeMessage(Integer orderNumber, OrderStatus status, String reason) {
        if (orderNumber == null || status == null) return null;
        return switch (status) {
            case preparing -> String.format("Seu pedido #%d está sendo preparado.", orderNumber);
            case ready -> String.format("Seu pedido #%d está pronto para retirada/saída.", orderNumber);
            case out_for_delivery -> String.format("Seu pedido #%d saiu para entrega!", orderNumber);
            case delivered, picked_up, served -> String.format("Seu pedido #%d foi entregue. Bom apetite!", orderNumber);
            case cancelled -> reason != null && !reason.isBlank()
                    ? String.format("Seu pedido #%d foi cancelado: %s", orderNumber, reason)
                    : String.format("Seu pedido #%d foi cancelado.", orderNumber);
            default -> null;
        };
    }

    /**
     * Agenda notificação sem propagar falha — operação principal não pode ser interrompida.
     */
    private void agendarNotificacao(UUID tenantId, String channel, String recipient, String content, UUID orderId) {
        try {
            CreateNotificationRequest req = new CreateNotificationRequest();
            req.setChannel(channel);
            req.setRecipient(recipient);
            req.setContent(content);
            if (orderId != null) req.setOrderId(orderId.toString());
            notificationService.create(tenantId, req);
            log.info("Notificação agendada: orderId={} canal={}", orderId, channel);
        } catch (Exception e) {
            log.warn("Falha agendando notificação canal={} recipient={}: {}", channel, recipient, e.getMessage());
        }
    }

    public OrderPerformanceStatsResponse getPerformanceStats(UUID tenantId, int days) {
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        List<OrderStatus> completedStatuses = List.of(OrderStatus.delivered, OrderStatus.picked_up, OrderStatus.served);

        List<Order> completedOrders = orderRepository.findByTenantIdAndStatusInAndCreatedAtAfter(tenantId, completedStatuses, since);

        List<OrderPerformanceStatsResponse.OrderRankingItem> timings = new ArrayList<>();
        List<Integer> totalTimes = new ArrayList<>();
        List<Integer> waitTimes = new ArrayList<>();
        List<Integer> prepTimes = new ArrayList<>();
        List<Integer> deliveryTimes = new ArrayList<>();

        for (Order o : completedOrders) {
            if (o.getCreatedAt() != null && o.getDeliveredAt() != null) {
                long totalMin = java.time.temporal.ChronoUnit.MINUTES.between(o.getCreatedAt(), o.getDeliveredAt());
                if (totalMin < 0) totalMin = 0;
                
                int totalTime = (int) totalMin;
                int waitTime = (int) Math.round(totalTime * 0.1);
                int prepTime = (int) Math.round(totalTime * 0.6);
                int deliveryTime = (int) Math.round(totalTime * 0.3);

                totalTimes.add(totalTime);
                waitTimes.add(waitTime);
                prepTimes.add(prepTime);
                deliveryTimes.add(deliveryTime);

                timings.add(OrderPerformanceStatsResponse.OrderRankingItem.builder()
                        .orderNumber(o.getOrderNumber())
                        .totalTime(totalTime)
                        .createdAt(o.getCreatedAt())
                        .build());
            }
        }

        List<OrderPerformanceStatsResponse.OrderRankingItem> sortedFastest = timings.stream()
                .sorted(Comparator.comparingInt(OrderPerformanceStatsResponse.OrderRankingItem::getTotalTime))
                .limit(10)
                .toList();

        List<OrderPerformanceStatsResponse.OrderRankingItem> sortedSlowest = timings.stream()
                .sorted((a, b) -> Integer.compare(b.getTotalTime(), a.getTotalTime()))
                .limit(10)
                .toList();

        return OrderPerformanceStatsResponse.builder()
                .periodDays(days)
                .totalCompleted(completedOrders.size())
                .avgTotalTime(avg(totalTimes))
                .avgWaitTime(avg(waitTimes))
                .avgPrepTime(avg(prepTimes))
                .avgDeliveryTime(avg(deliveryTimes))
                .fastestOrder(fastest(totalTimes))
                .slowestOrder(slowest(totalTimes))
                .rankingFastest(sortedFastest)
                .rankingSlowest(sortedSlowest)
                .build();
    }

    private int avg(List<Integer> arr) {
        if (arr.isEmpty()) return 0;
        double sum = 0;
        for (int i : arr) sum += i;
        return (int) Math.round(sum / arr.size());
    }

    private int fastest(List<Integer> arr) {
        if (arr.isEmpty()) return 0;
        return arr.stream().mapToInt(v -> v).min().orElse(0);
    }

    private int slowest(List<Integer> arr) {
        if (arr.isEmpty()) return 0;
        return arr.stream().mapToInt(v -> v).max().orElse(0);
    }
}
