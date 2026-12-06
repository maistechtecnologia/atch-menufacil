package br.com.menufacil.service.ai;

import br.com.menufacil.domain.enums.OrderStatus;
import br.com.menufacil.domain.exception.AiUnavailableException;
import br.com.menufacil.domain.models.Customer;
import br.com.menufacil.domain.models.LoyaltyTier;
import br.com.menufacil.domain.models.Order;
import br.com.menufacil.domain.models.OrderItem;
import br.com.menufacil.dto.ai.LoyaltyInsightsResponse;
import br.com.menufacil.dto.ai.SalesInsightsResponse;
import br.com.menufacil.repository.CustomerRepository;
import br.com.menufacil.repository.LoyaltyTierRepository;
import br.com.menufacil.repository.OrderRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Serviço de insights de IA para vendas e fidelidade.
 * Agrega dados reais do tenant, constrói prompts e delega ao DeepSeekClient.
 * Cache em memória por ~1h por tenant+tipo para reduzir custo/latência.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiInsightsService {

    private static final long CACHE_TTL_MS = 60 * 60 * 1000L; // 1 hora
    private static final int MIN_ORDERS_FOR_INSIGHTS = 5;

    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;
    private final LoyaltyTierRepository loyaltyTierRepository;
    private final DeepSeekClient deepSeekClient;
    private final ObjectMapper objectMapper;

    // Cache: chave = "<tenantId>:<tipo>", valor = [timestamp, resultado]
    private final ConcurrentHashMap<String, CacheEntry<?>> cache = new ConcurrentHashMap<>();

    // -------------------------------------------------------------------------
    // Sales Insights
    // -------------------------------------------------------------------------

    public SalesInsightsResponse getSalesInsights(UUID tenantId) {
        String cacheKey = tenantId + ":sales";
        SalesInsightsResponse cached = fromCache(cacheKey, SalesInsightsResponse.class);
        if (cached != null) {
            log.debug("Cache hit para sales insights tenant={}", tenantId);
            return cached;
        }

        // Busca pedidos dos últimos 90 dias.
        // createdAt é gerado por @CreationTimestamp (Hibernate), que usa a JVM time-zone.
        // A JVM roda em UTC (padrão em contêineres) — logo createdAt é UTC armazenado como
        // LocalDateTime UTC. Usamos ZoneOffset.UTC aqui para garantir consistência e
        // adicionamos 1h de folga no until para nunca excluir pedidos recém-criados.
        LocalDateTime since = LocalDate.now(ZoneOffset.UTC).minusDays(90).atStartOfDay();
        LocalDateTime until = LocalDateTime.now(ZoneOffset.UTC).plusHours(1);
        List<Order> orders = orderRepository.findWithItemsByTenantIdAndCreatedAtBetween(tenantId, since, until);

        SalesInsightsResponse response;
        if (orders.size() < MIN_ORDERS_FOR_INSIGHTS) {
            response = new SalesInsightsResponse(
                    Instant.now(),
                    List.of(),
                    List.of(),
                    List.of(),
                    List.of(),
                    "Dados insuficientes para gerar insights. São necessários pelo menos "
                            + MIN_ORDERS_FOR_INSIGHTS + " pedidos nos últimos 90 dias."
            );
        } else {
            String dataJson = buildSalesDataJson(orders);
            String systemPrompt = buildSalesSystemPrompt();
            String content = deepSeekClient.chat(systemPrompt, dataJson);
            response = parseSalesInsights(content);
        }

        putCache(cacheKey, response);
        return response;
    }

    private String buildSalesDataJson(List<Order> orders) {
        try {
            List<Order> completed = orders.stream()
                    .filter(o -> o.getStatus() != OrderStatus.cancelled)
                    .toList();

            // Pedidos por dia da semana (1=seg..7=dom em pt-BR)
            Map<String, Long> byDayOfWeek = completed.stream()
                    .filter(o -> o.getCreatedAt() != null)
                    .collect(Collectors.groupingBy(
                            o -> o.getCreatedAt().getDayOfWeek().name().toLowerCase(),
                            Collectors.counting()
                    ));

            // Pedidos por hora do dia
            Map<Integer, Long> byHour = completed.stream()
                    .filter(o -> o.getCreatedAt() != null)
                    .collect(Collectors.groupingBy(
                            o -> o.getCreatedAt().getHour(),
                            Collectors.counting()
                    ));

            // Receita total
            BigDecimal totalRevenue = completed.stream()
                    .map(Order::getTotal)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            // Ticket médio
            BigDecimal avgTicket = completed.isEmpty() ? BigDecimal.ZERO
                    : totalRevenue.divide(BigDecimal.valueOf(completed.size()), 2, RoundingMode.HALF_UP);

            // Top produtos (por quantidade vendida)
            Map<String, Long> productCounts = completed.stream()
                    .flatMap(o -> o.getItems().stream())
                    .collect(Collectors.groupingBy(
                            item -> item.getProductName() != null ? item.getProductName() : "Desconhecido",
                            Collectors.summingLong(OrderItem::getQuantity)
                    ));

            List<Map<String, Object>> topProducts = productCounts.entrySet().stream()
                    .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                    .limit(10)
                    .map(e -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("product", e.getKey());
                        m.put("quantity", e.getValue());
                        return m;
                    })
                    .toList();

            // Receita por dia da semana (para referência)
            Map<String, BigDecimal> revenueByDay = completed.stream()
                    .filter(o -> o.getCreatedAt() != null && o.getTotal() != null)
                    .collect(Collectors.groupingBy(
                            o -> o.getCreatedAt().getDayOfWeek().name().toLowerCase(),
                            Collectors.reducing(BigDecimal.ZERO, Order::getTotal, BigDecimal::add)
                    ));

            Map<String, Object> data = new LinkedHashMap<>();
            LocalDate referenceDate = LocalDate.now(ZoneOffset.UTC);
            data.put("dataReferencia", referenceDate.toString());
            data.put("fusoHorario", "UTC");
            data.put("geradoEm", Instant.now().toString());
            data.put("diasParaPrevisao", java.util.stream.IntStream.rangeClosed(1, 7)
                    .mapToObj(day -> referenceDate.plusDays(day).toString()).toList());
            data.put("periodo", "últimos 90 dias");
            data.put("totalPedidos", completed.size());
            data.put("totalCancelados", orders.size() - completed.size());
            data.put("receitaTotal", totalRevenue);
            data.put("ticketMedio", avgTicket);
            data.put("pedidosPorDiaSemana", byDayOfWeek);
            data.put("receitaPorDiaSemana", revenueByDay);
            data.put("pedidosPorHora", byHour);
            data.put("topProdutos", topProducts);

            return objectMapper.writeValueAsString(data);
        } catch (Exception e) {
            log.error("Erro ao serializar dados de vendas: {}", e.getMessage(), e);
            throw new AiUnavailableException("Não foi possível preparar os dados de vendas para a IA.", e);
        }
    }

    private String buildSalesSystemPrompt() {
        return """
                Você é um analista de dados especialista em restaurantes. Analise os dados de vendas fornecidos
                e retorne EXATAMENTE o JSON abaixo (sem markdown, sem explicações, apenas JSON puro):
                {
                  "generatedAt": "<ISO-8601 UTC>",
                  "bestDays": [{"day": "<english_day>", "label": "<Dia pt-BR>", "score": <0-100>, "reason": "<texto curto>"}],
                  "bestHours": [{"hour": <0-23>, "label": "<Xh>", "score": <0-100>}],
                  "demandForecast": [{"date": "<YYYY-MM-DD>", "label": "<Dia>", "expectedOrders": <int>, "expectedRevenue": <float>, "confidence": "<low|medium|high>"}],
                  "promotionSuggestions": [{"title": "...", "description": "...", "suggestedDiscount": "...", "targetWindow": "...", "rationale": "..."}],
                  "summary": "<parágrafo em pt-BR com o insight principal>"
                }
                Regras:
                - bestDays: top 3 dias com maior volume, score 0-100 normalizado
                - bestHours: top 3 horas com maior volume, score 0-100 normalizado
                - demandForecast: use EXATAMENTE as 7 datas de diasParaPrevisao, baseado nos padrões históricos
                - A data atual é dataReferencia e o fuso é fusoHorario; não invente outra data de referência
                - promotionSuggestions: 2-3 sugestões específicas para aumentar receita nos horários fracos
                - Toda a resposta deve estar em português brasileiro
                - generatedAt deve ser o timestamp atual em ISO-8601 UTC
                """;
    }

    private SalesInsightsResponse parseSalesInsights(String json) {
        String cleaned = stripMarkdownFences(json);
        try {
            SalesInsightsResponse parsed = objectMapper.readValue(cleaned, SalesInsightsResponse.class);
            return new SalesInsightsResponse(Instant.now(), parsed.bestDays(), parsed.bestHours(),
                    parsed.demandForecast(), parsed.promotionSuggestions(), parsed.summary());
        } catch (Exception e) {
            log.error("Falha ao parsear resposta DeepSeek (sales): {} | raw='{}'", e.getMessage(), cleaned);
            return new SalesInsightsResponse(
                    Instant.now(),
                    List.of(),
                    List.of(),
                    List.of(),
                    List.of(),
                    "Não foi possível processar a resposta da IA. Tente novamente."
            );
        }
    }

    /**
     * Remove delimitadores de bloco de código Markdown (```json ... ```) que o DeepSeek
     * às vezes retorna mesmo com response_format=json_object, prevenindo falha silenciosa
     * no Jackson e tornando os arrays de insights erroneamente vazios.
     */
    private String stripMarkdownFences(String raw) {
        if (raw == null) return "";
        String trimmed = raw.strip();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline != -1) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.lastIndexOf("```")).strip();
            }
        }
        return trimmed;
    }

    // -------------------------------------------------------------------------
    // Loyalty Insights
    // -------------------------------------------------------------------------

    public LoyaltyInsightsResponse getLoyaltyInsights(UUID tenantId) {
        String cacheKey = tenantId + ":loyalty";
        LoyaltyInsightsResponse cached = fromCache(cacheKey, LoyaltyInsightsResponse.class);
        if (cached != null) {
            log.debug("Cache hit para loyalty insights tenant={}", tenantId);
            return cached;
        }

        List<Customer> customers = customerRepository.findByTenantId(tenantId);
        List<LoyaltyTier> tiers = loyaltyTierRepository.findByTenantIdOrderBySortOrderAscMinPointsAsc(tenantId);

        LoyaltyInsightsResponse response;
        if (customers.isEmpty()) {
            response = new LoyaltyInsightsResponse(
                    Instant.now(),
                    List.of(),
                    List.of(),
                    List.of(),
                    "Nenhum cliente cadastrado. Dados insuficientes para gerar insights de fidelidade."
            );
        } else {
            // Busca último pedido de cada cliente para calcular "em risco"
            Map<UUID, LocalDateTime> lastOrderByCustomer = buildLastOrderMap(tenantId, customers);

            String dataJson = buildLoyaltyDataJson(customers, tiers, lastOrderByCustomer);
            String systemPrompt = buildLoyaltySystemPrompt();
            String content = deepSeekClient.chat(systemPrompt, dataJson);
            response = parseLoyaltyInsights(content);
        }

        putCache(cacheKey, response);
        return response;
    }

    private Map<UUID, LocalDateTime> buildLastOrderMap(UUID tenantId, List<Customer> customers) {
        Map<UUID, LocalDateTime> result = new HashMap<>();
        // Busca pedidos dos últimos 180 dias para detectar inatividade.
        // Mesma correção tz: UTC consistente com createdAt (@CreationTimestamp UTC).
        LocalDateTime since = LocalDate.now(ZoneOffset.UTC).minusDays(180).atStartOfDay();
        LocalDateTime until = LocalDateTime.now(ZoneOffset.UTC).plusHours(1);
        List<Order> recentOrders = orderRepository.findByTenantIdAndCreatedAtBetween(tenantId, since, until);

        recentOrders.stream()
                .filter(o -> o.getCustomerId() != null && o.getCreatedAt() != null)
                .forEach(o -> result.merge(o.getCustomerId(), o.getCreatedAt(),
                        (a, b) -> a.isAfter(b) ? a : b));
        return result;
    }

    private String buildLoyaltyDataJson(List<Customer> customers,
                                         List<LoyaltyTier> tiers,
                                         Map<UUID, LocalDateTime> lastOrderMap) {
        try {
            LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);

            // Estatísticas de pontos
            IntSummaryStatistics pointsStats = customers.stream()
                    .mapToInt(Customer::getLoyaltyPoints)
                    .summaryStatistics();

            // Segmentos por pontos
            long semPontos = customers.stream().filter(c -> c.getLoyaltyPoints() == 0).count();
            long baixoPontos = customers.stream().filter(c -> c.getLoyaltyPoints() > 0 && c.getLoyaltyPoints() < 100).count();
            long medioPontos = customers.stream().filter(c -> c.getLoyaltyPoints() >= 100 && c.getLoyaltyPoints() < 500).count();
            long altoPontos = customers.stream().filter(c -> c.getLoyaltyPoints() >= 500).count();

            // Clientes em risco (sem pedido há mais de 30 dias, mas que já pediram)
            List<Map<String, Object>> atRisk = customers.stream()
                    .filter(c -> {
                        LocalDateTime last = lastOrderMap.get(c.getId());
                        if (last == null) return false;
                        long daysSince = ChronoUnit.DAYS.between(last, now);
                        return daysSince >= 30 && daysSince <= 120;
                    })
                    .sorted(Comparator.comparingInt(Customer::getLoyaltyPoints).reversed())
                    .limit(10)
                    .map(c -> {
                        LocalDateTime last = lastOrderMap.get(c.getId());
                        long days = ChronoUnit.DAYS.between(last, now);
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("customerId", c.getId().toString());
                        m.put("name", c.getName());
                        m.put("loyaltyPoints", c.getLoyaltyPoints());
                        m.put("diasSemPedido", days);
                        return m;
                    })
                    .toList();

            // Tiers existentes
            List<Map<String, Object>> tiersData = tiers.stream()
                    .map(t -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("name", t.getName());
                        m.put("minPoints", t.getMinPoints());
                        m.put("benefits", t.getBenefits());
                        m.put("multiplier", t.getMultiplier());
                        return m;
                    })
                    .toList();

            Map<String, Object> data = new LinkedHashMap<>();
            data.put("totalClientes", customers.size());
            data.put("mediaLoyaltyPoints", pointsStats.getCount() > 0 ? pointsStats.getAverage() : 0);
            data.put("maxLoyaltyPoints", pointsStats.getCount() > 0 ? pointsStats.getMax() : 0);
            data.put("clientesSemPontos", semPontos);
            data.put("clientesBaixoPontos_1_99", baixoPontos);
            data.put("clientesMedioPontos_100_499", medioPontos);
            data.put("clientesAltoPontos_500plus", altoPontos);
            data.put("clientesEmRisco", atRisk);
            data.put("tiersAtuais", tiersData);

            return objectMapper.writeValueAsString(data);
        } catch (Exception e) {
            log.error("Erro ao serializar dados de fidelidade: {}", e.getMessage(), e);
            return "{\"erro\": \"Falha ao preparar dados\"}";
        }
    }

    private String buildLoyaltySystemPrompt() {
        return """
                Você é um especialista em programas de fidelidade para restaurantes. Analise os dados fornecidos
                e retorne EXATAMENTE o JSON abaixo (sem markdown, sem explicações, apenas JSON puro):
                {
                  "generatedAt": "<ISO-8601 UTC>",
                  "tierSuggestions": [{"name": "...", "minPoints": <int>, "benefits": ["...", "..."], "rationale": "..."}],
                  "atRiskCustomers": [{"customerId": "<uuid>", "name": "...", "lastOrderDays": <int>, "suggestedAction": "..."}],
                  "personalizedOffers": [{"segment": "...", "offer": "...", "rationale": "..."}],
                  "summary": "<parágrafo em pt-BR com o insight principal>"
                }
                Regras:
                - tierSuggestions: 2-4 sugestões de tiers baseadas na distribuição atual de pontos
                - atRiskCustomers: liste os clientes em risco fornecidos com ações personalizadas (máx 5)
                - personalizedOffers: 2-3 ofertas para segmentos distintos (VIP, em risco, novos)
                - Toda a resposta deve estar em português brasileiro
                - generatedAt deve ser o timestamp atual em ISO-8601 UTC
                - lastOrderDays deve usar o campo "diasSemPedido" dos dados
                """;
    }

    private LoyaltyInsightsResponse parseLoyaltyInsights(String json) {
        String cleaned = stripMarkdownFences(json);
        try {
            return objectMapper.readValue(cleaned, LoyaltyInsightsResponse.class);
        } catch (Exception e) {
            log.error("Falha ao parsear resposta DeepSeek (loyalty): {} | raw='{}'", e.getMessage(), cleaned);
            return new LoyaltyInsightsResponse(
                    Instant.now(),
                    List.of(),
                    List.of(),
                    List.of(),
                    "Não foi possível processar a resposta da IA. Tente novamente."
            );
        }
    }

    // -------------------------------------------------------------------------
    // Cache helpers
    // -------------------------------------------------------------------------

    @SuppressWarnings("unchecked")
    private <T> T fromCache(String key, Class<T> type) {
        CacheEntry<?> entry = cache.get(key);
        if (entry == null) return null;
        if (System.currentTimeMillis() - entry.timestamp > CACHE_TTL_MS) {
            cache.remove(key);
            return null;
        }
        return (T) entry.value;
    }

    private <T> void putCache(String key, T value) {
        cache.put(key, new CacheEntry<>(System.currentTimeMillis(), value));
    }

    private record CacheEntry<T>(long timestamp, T value) {}
}
