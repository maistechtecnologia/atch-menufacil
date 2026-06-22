package br.com.menufacil.service.ai;

import br.com.menufacil.config.DeepSeekProperties;
import br.com.menufacil.domain.exception.AiNotConfiguredException;
import br.com.menufacil.domain.exception.AiUnavailableException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;

/**
 * Cliente HTTP para a API do DeepSeek (compatível com OpenAI).
 * Chama POST /chat/completions com response_format=json_object.
 * Retorna o conteúdo do assistant message como String JSON.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DeepSeekClient {

    private final DeepSeekProperties properties;
    private final ObjectMapper objectMapper;

    private RestClient restClient;

    @PostConstruct
    void init() {
        restClient = RestClient.builder()
                .baseUrl(properties.getBaseUrl())
                .defaultHeader("Authorization", "Bearer " + properties.getApiKey())
                .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    /**
     * Envia uma conversa (system + user) para o DeepSeek e retorna o JSON da resposta.
     *
     * @param systemPrompt instrução de sistema com formato esperado
     * @param userPrompt   dados do tenant a serem analisados
     * @return conteúdo da mensagem do assistant (JSON string)
     * @throws AiNotConfiguredException se a chave não estiver configurada
     * @throws AiUnavailableException   em caso de timeout ou erro de rede
     */
    public String chat(String systemPrompt, String userPrompt) {
        if (!properties.isConfigured()) {
            throw new AiNotConfiguredException();
        }

        try {
            ObjectNode body = objectMapper.createObjectNode();
            body.put("model", properties.getModel());

            ArrayNode messages = body.putArray("messages");

            ObjectNode system = messages.addObject();
            system.put("role", "system");
            system.put("content", systemPrompt);

            ObjectNode user = messages.addObject();
            user.put("role", "user");
            user.put("content", userPrompt);

            ObjectNode responseFormat = body.putObject("response_format");
            responseFormat.put("type", "json_object");

            body.put("temperature", 0.7);

            String responseBody = restClient.post()
                    .uri("/chat/completions")
                    .body(body)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            (request, response) -> {
                                String msg = "DeepSeek retornou HTTP " + response.getStatusCode().value();
                                log.error(msg);
                                throw new AiUnavailableException("Falha ao consultar a IA. Tente novamente.");
                            })
                    .body(String.class);

            JsonNode root = objectMapper.readTree(responseBody);
            return root.path("choices").get(0).path("message").path("content").asText();

        } catch (AiNotConfiguredException | AiUnavailableException e) {
            throw e;
        } catch (ResourceAccessException e) {
            log.warn("Timeout ao chamar DeepSeek: {}", e.getMessage());
            throw new AiUnavailableException("Falha ao consultar a IA. Tente novamente.", e);
        } catch (RestClientException e) {
            log.error("Erro de rede ao chamar DeepSeek: {}", e.getMessage());
            throw new AiUnavailableException("Falha ao consultar a IA. Tente novamente.", e);
        } catch (Exception e) {
            log.error("Erro inesperado ao chamar DeepSeek: {}", e.getMessage(), e);
            throw new AiUnavailableException("Falha ao consultar a IA. Tente novamente.", e);
        }
    }
}
