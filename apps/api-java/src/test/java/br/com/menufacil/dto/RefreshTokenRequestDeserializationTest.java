package br.com.menufacil.dto;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * O contrato JSON da API e camelCase (da853de). Os clients que ainda usam
 * snake_case (manager, waiter, desktop) convertem as chaves na propria camada
 * de API antes de chamar {@code /auth/refresh}.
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
    void shouldAceitarBodyVazioSemQuebrar() throws Exception {
        String json = "{}";

        RefreshTokenRequest request = mapper.readValue(json, RefreshTokenRequest.class);

        assertThat(request.getRefreshToken()).isNull();
    }
}
