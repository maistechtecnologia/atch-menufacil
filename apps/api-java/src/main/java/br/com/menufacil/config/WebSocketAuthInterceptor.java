package br.com.menufacil.config;

import br.com.menufacil.config.security.JwtService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Intercepta frames STOMP do WebSocket para:
 *   1. CONNECT  — valida JWT (header Authorization: Bearer ...) e
 *                 associa um Principal autenticado a sessao.
 *   2. SUBSCRIBE — garante que o usuario so consiga ouvir topicos do proprio tenant
 *                  (/topic/tenant/{tenantId}/**). Bloqueia tentativa de cross-tenant.
 *
 * Pattern espelhado do smartobra360/ChatSecurityInterceptor — autenticacao no CONNECT,
 * autorizacao por destino no SUBSCRIBE.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final String TENANT_TOPIC_PREFIX = "/topic/tenant/";

    private final JwtService jwtService;

    @Override
    public Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            handleConnect(accessor);
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            handleSubscribe(accessor);
        }

        return message;
    }

    private void handleConnect(StompHeaderAccessor accessor) {
        String authHeader = firstHeader(accessor, "Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new AccessDeniedException("WebSocket CONNECT sem token Bearer");
        }
        String token = authHeader.substring(7).trim();

        Claims claims;
        try {
            claims = jwtService.extractAllClaims(token);
        } catch (Exception e) {
            log.warn("WebSocket CONNECT com token invalido: {}", e.getMessage());
            throw new AccessDeniedException("Token JWT invalido");
        }

        if (claims.getExpiration() != null && claims.getExpiration().getTime() < System.currentTimeMillis()) {
            throw new AccessDeniedException("Token JWT expirado");
        }

        String subject = claims.getSubject();
        String tenantId = claims.get("tenant_id", String.class);

        WebSocketPrincipal principal = new WebSocketPrincipal(subject, tenantId);
        var auth = new UsernamePasswordAuthenticationToken(principal, null, List.of());
        accessor.setUser(auth);

        log.debug("WebSocket autenticado: subject={} tenantId={}", subject, tenantId);
    }

    private void handleSubscribe(StompHeaderAccessor accessor) {
        Object user = accessor.getUser();
        if (!(user instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof WebSocketPrincipal principal)) {
            throw new AccessDeniedException("Sessao nao autenticada");
        }

        String destination = accessor.getDestination();
        if (destination == null) {
            return;
        }

        if (destination.startsWith(TENANT_TOPIC_PREFIX)) {
            String suffix = destination.substring(TENANT_TOPIC_PREFIX.length());
            int slash = suffix.indexOf('/');
            String tenantIdInTopic = slash < 0 ? suffix : suffix.substring(0, slash);
            if (principal.tenantId() == null || !principal.tenantId().equals(tenantIdInTopic)) {
                log.warn("SUBSCRIBE bloqueado: subject={} tenantToken={} topic={}",
                        principal.subject(), principal.tenantId(), destination);
                throw new AccessDeniedException("Topico fora do tenant do usuario");
            }
        }
    }

    private String firstHeader(StompHeaderAccessor accessor, String name) {
        List<String> values = accessor.getNativeHeader(name);
        return values == null || values.isEmpty() ? null : values.get(0);
    }

    /**
     * Principal leve guardado na sessao STOMP — carrega subject + tenantId
     * extraidos do JWT, sem precisar bater no banco a cada frame.
     */
    public record WebSocketPrincipal(String subject, String tenantId) implements java.security.Principal {
        @Override public String getName() { return subject; }
    }
}
