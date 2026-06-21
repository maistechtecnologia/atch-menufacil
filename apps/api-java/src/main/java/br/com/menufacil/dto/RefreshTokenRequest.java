package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;

/**
 * Body do endpoint POST /auth/refresh — recebe o refresh token emitido no login.
 *
 * <p>Aceita tanto {@code refreshToken} (camelCase, padrao novo) quanto {@code refresh_token}
 * (snake_case, compat com o contrato NestJS) via {@link JsonAlias}. O campo e opcional:
 * o controller faz fallback para os cookies {@code refreshToken} e {@code customer_refresh_token}
 * quando o body nao traz o token. A validacao final acontece em
 * {@link br.com.menufacil.service.AuthService#refreshAccessToken(String)}.
 */
@Data
public class RefreshTokenRequest {

    @JsonAlias("refresh_token")
    private String refreshToken;
}
