package br.com.menufacil.domain.exception;

/**
 * Lançada quando a chamada ao DeepSeek falha por timeout ou erro de rede.
 * Mapeada para HTTP 502 pelo GlobalExceptionHandler.
 */
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

    public AiUnavailableException(String message) {
        super(message);
    }
}
