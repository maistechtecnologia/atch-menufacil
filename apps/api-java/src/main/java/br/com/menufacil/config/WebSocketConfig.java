package br.com.menufacil.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Configura STOMP-over-WebSocket com SockJS fallback.
 *
 * <ul>
 *   <li>Endpoint:   /ws (handshake; aceita origens dev e prod)</li>
 *   <li>Broker:     /topic/** (server -> client broadcasts)</li>
 *   <li>App prefix: /app/**   (client -> server, sem uso ativo por ora)</li>
 *   <li>Auth:       {@link WebSocketAuthInterceptor} valida JWT no CONNECT
 *                   e bloqueia SUBSCRIBE fora do tenant do usuario.</li>
 * </ul>
 *
 * Eventos sao publicados via {@link br.com.menufacil.service.WebSocketService}
 * em {@code /topic/tenant/{tenantId}} com envelope {@code {event, data, timestamp}}.
 */
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final WebSocketAuthInterceptor webSocketAuthInterceptor;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic");
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns(
                        "http://localhost:*",
                        "https://localhost:*",
                        "https://menufacil.maistechtecnologia.com.br",
                        "https://*.menufacil.maistechtecnologia.com.br",
                        // App desktop (Tauri): macOS e Linux usam tauri://localhost; Windows, http(s)://tauri.localhost.
                        // Ele conecta direto em /ws/websocket, sem SockJS.
                        "tauri://localhost",
                        "http://tauri.localhost",
                        "https://tauri.localhost"
                )
                .withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(webSocketAuthInterceptor);
    }
}
