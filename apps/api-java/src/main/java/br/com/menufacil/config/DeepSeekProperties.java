package br.com.menufacil.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Propriedades de configuração do DeepSeek AI.
 * Lidas de application.yml sob o prefixo "deepseek".
 * A chave de API NUNCA é hardcodada — vem de env DEEPSEEK_API_KEY.
 */
@Component
@ConfigurationProperties(prefix = "deepseek")
public class DeepSeekProperties {

    /** Chave de API. Vazia = IA não configurada (endpoints retornam 503). */
    private String apiKey = "";

    /** URL base da API DeepSeek. */
    private String baseUrl = "https://api.deepseek.com";

    /** Modelo padrão a ser utilizado. */
    private String model = "deepseek-flash";

    /** Timeout em segundos para chamadas HTTP ao DeepSeek. */
    private int timeoutSeconds = 30;

    public String getApiKey() {
        return apiKey;
    }

    public void setApiKey(String apiKey) {
        this.apiKey = apiKey;
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public int getTimeoutSeconds() {
        return timeoutSeconds;
    }

    public void setTimeoutSeconds(int timeoutSeconds) {
        this.timeoutSeconds = timeoutSeconds;
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }
}
