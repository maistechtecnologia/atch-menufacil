package br.com.menufacil.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Garante que o {@link RefreshTokenRequest} aceita o body em snake_case
 * ({@code refresh_token}) emitido pelos clients legados (web, manager, waiter
 * ainda apontando para o contrato NestJS), alem do camelCase padrao novo.
 */
class RefreshTokenRequestDeserializationTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void shouldDeserializarBodyEmCamelCase() throws Exception {
        String json = "{\"refreshToken\":\"token-camel\"}";

        RefreshTokenRequest request = mapper.readValue(json, RefreshTokenRequest.class);

        assertThat(request.getRefreshToken()).isEqualTo("token-camel");
    }

    @Test
    void shouldDeserializarBodyEmSnakeCaseViaJsonAlias() throws Exception {
        String json = "{\"refresh_token\":\"token-snake\"}";

        RefreshTokenRequest request = mapper.readValue(json, RefreshTokenRequest.class);

        assertThat(request.getRefreshToken()).isEqualTo("token-snake");
    }

    @Test
    void shouldAceitarBodyVazioSemQuebrar() throws Exception {
        String json = "{}";

        RefreshTokenRequest request = mapper.readValue(json, RefreshTokenRequest.class);

        assertThat(request.getRefreshToken()).isNull();
    }
}
