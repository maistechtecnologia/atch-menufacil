package br.com.menufacil.service.ai;

import br.com.menufacil.config.DeepSeekProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class DeepSeekClientTest {
    @Test
    void shouldSendFlashModelByDefault() {
        DeepSeekProperties properties = new DeepSeekProperties();
        properties.setApiKey("test-key");
        RestClient.Builder builder = RestClient.builder().baseUrl(properties.getBaseUrl());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        DeepSeekClient client = new DeepSeekClient(properties, new ObjectMapper());
        ReflectionTestUtils.setField(client, "restClient", builder.build());

        server.expect(requestTo("https://api.deepseek.com/chat/completions"))
                .andExpect(jsonPath("$.model").value("deepseek-flash"))
                .andRespond(withSuccess("{\"choices\":[{\"message\":{\"content\":\"{\\\"ok\\\":true}\"}}]}", MediaType.APPLICATION_JSON));

        assertEquals("{\"ok\":true}", client.chat("Return JSON", "Analyze demo data"));
        server.verify();
    }
}
