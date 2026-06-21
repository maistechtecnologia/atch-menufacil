package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

/**
 * Resposta do endpoint POST /auth/refresh — entrega novos access + refresh tokens.
 * O {@code refreshToken} retornado e SEMPRE diferente do recebido (rotacao):
 * o cliente deve descartar o refresh antigo e usar este daqui pra frente.
 * Tentar reusar o antigo dispara 401.
 *
 * <p>Os nomes serializados ({@code access_token}/{@code refresh_token}) seguem o padrao
 * snake_case do contrato existente em {@link LoginResponse}.
 */
@Data
@Builder
public class RefreshTokenResponse {

    @JsonProperty("access_token")
    private String accessToken;

    @JsonProperty("refresh_token")
    private String refreshToken;
}
