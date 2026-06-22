package br.com.menufacil.domain.exception;

/**
 * Lançada quando DEEPSEEK_API_KEY não está configurada.
 * Mapeada para HTTP 503 pelo GlobalExceptionHandler.
 */
public class AiNotConfiguredException extends RuntimeException {

    public AiNotConfiguredException() {
        super("IA não configurada. Defina DEEPSEEK_API_KEY.");
    }
}
