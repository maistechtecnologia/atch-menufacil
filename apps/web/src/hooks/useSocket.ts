import { useEffect, useRef } from 'react';
import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { env } from '@/config/env';
import { useAppSelector } from '@/store/hooks';

/**
 * Envelope que o backend Java publica em todos os topicos `/topic/tenant/{tenantId}`.
 * Match com `WebSocketService.notifyTenant` (api-java).
 */
export interface TenantEnvelope<T = unknown> {
  event: string;
  data: T;
  timestamp: string;
}

interface UseSocketOptions {
  /** Map de evento -> handler. Filtrados pelo envelope.event. */
  handlers?: Record<string, (data: unknown) => void>;
  /** Quando true, conecta mesmo sem token (so para uso publico futuro). Default: false. */
  allowAnonymous?: boolean;
}

/**
 * Hook generico que estabelece UMA conexao STOMP/SockJS por sessao admin e
 * assina o topico do tenant do usuario. Pattern copiado do smartobra360
 * (ChatSecurityInterceptor + STOMP no front).
 *
 * O backend valida JWT no CONNECT e bloqueia SUBSCRIBE fora do tenant,
 * entao o hook nao precisa repassar `tenantSlug` na URL — basta enviar
 * o Authorization header e assinar `/topic/tenant/{tenantId}`.
 */
export function useSocket({ handlers, allowAnonymous = false }: UseSocketOptions = {}) {
  const { user, accessToken } = useAppSelector((s) => s.adminAuth);
  const clientRef = useRef<Client | null>(null);
  const subscriptionRef = useRef<StompSubscription | null>(null);
  // Mantem o map de handlers atualizado sem reconectar a cada mudanca.
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const tenantId = user?.tenantId;
    if (!tenantId) return;
    if (!accessToken && !allowAnonymous) return;

    // Backend usa context-path `/api`, entao SockJS handshake bate em /api/ws.
    const wsHttpUrl = `${env.apiUrl.replace(/\/$/, '')}/ws`;
    const client = new Client({
      // SockJS faz fallback http -> ws automaticamente; backend usa setAllowedOriginPatterns.
      webSocketFactory: () => new SockJS(wsHttpUrl),
      connectHeaders: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      // Reconexao agressiva: usuario perde rede, volta sozinho.
      reconnectDelay: 5_000,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
    });

    client.onConnect = () => {
      subscriptionRef.current = client.subscribe(
        `/topic/tenant/${tenantId}`,
        (message: IMessage) => {
          try {
            const envelope = JSON.parse(message.body) as TenantEnvelope;
            const handler = handlersRef.current?.[envelope.event];
            if (handler) handler(envelope.data);
          } catch (err) {
            console.warn('[useSocket] payload invalido', err);
          }
        },
      );
    };

    client.onStompError = (frame) => {
      console.error('[useSocket] STOMP error', frame.headers['message'], frame.body);
    };

    client.activate();
    clientRef.current = client;

    return () => {
      subscriptionRef.current?.unsubscribe();
      subscriptionRef.current = null;
      void client.deactivate();
      clientRef.current = null;
    };
  }, [user?.tenantId, accessToken, allowAnonymous]);

  return clientRef;
}
