package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RefreshTokenResponse {

    private String accessToken;
    private String refreshToken;

    /**
     * Tipo do sujeito autenticado: "admin" ou "customer".
     * Usado pelo AuthController para definir o cookie correto
     * sem sobrescrever a sessão do outro contexto.
     */
    private String subjectType;
}
