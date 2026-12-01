import { useEffect, useRef, useCallback } from 'react';
import { Client, type IMessage } from '@stomp/stompjs';
import { invoke } from '@tauri-apps/api/core';
import { useAppSelector } from '@/store/hooks';
import { baseApi } from '@/api/baseApi';
import { env } from '@/config/env';
import { api, useUpdateOrderStatusMutation } from '@/api/api';
import { store } from '@/store';
import { toSnakeKeys } from '@/lib/keyCase';
import { orderJsonParaImpressao } from '@/lib/printOrder';
import { renovarSessao, segundosAteVencer } from '@/lib/sessao';
import { playNewOrderSound, playStatusUpdateSound } from '@/utils/sounds';

/** Envelope que a API Java publica em /topic/tenant/{tenantId} (WebSocketService.notifyTenant). */
interface TenantEnvelope {
  event: string;
  data: unknown;
  timestamp: string;
}

/**
 * Endereço do STOMP: o endpoint /ws da API, direto pelo WebSocket nativo
 * (/ws/websocket), sem o SockJS que o app web usa.
 */
function brokerUrl(): string {
  const url = new URL(env.apiUrl, window.location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = `${url.pathname.replace(/\/$/, '')}/ws/websocket`;
  url.search = '';
  return url.toString();
}

/** tenant_id do JWT: é o mesmo que a API confere ao autorizar o SUBSCRIBE. */
function tenantIdDoToken(token: string): string | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    return typeof json.tenant_id === 'string' ? json.tenant_id : null;
  } catch {
    return null;
  }
}

function invalidarPedidos() {
  store.dispatch(baseApi.util.invalidateTags(['Orders', 'CashRegister', 'Dashboard']));
}

export function useWebSocket() {
  const clientRef = useRef<Client | null>(null);
  const pendingOrdersRef = useRef<Set<string>>(new Set());
  // Só a loja entra nas dependências: a troca de token a cada renovação não derruba a conexão.
  const tenantId = useAppSelector(
    (s) => (s.auth.token ? tenantIdDoToken(s.auth.token) : null) ?? s.auth.user?.tenant_id ?? null,
  );
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [updateOrderStatus] = useUpdateOrderStatusMutation();

  const handleNewOrder = useCallback(
    (order: any) => {
      // Play sound (if enabled)
      const soundEnabled = localStorage.getItem('desktop_sound') !== 'false';
      if (soundEnabled) playNewOrderSound();

      // Show browser notification
      if (Notification.permission === 'granted') {
        new Notification('Novo Pedido!', {
          body: `Pedido #${order.order_number || order.id?.slice(0, 6)} recebido`,
          icon: '/favicon.ico',
        });
      }

      // Auto-confirm if enabled
      const autoConfirm = localStorage.getItem('desktop_auto_confirm') === 'true';
      if (autoConfirm && order.id) {
        updateOrderStatus({ id: order.id, status: 'confirmed' }).catch(() => {});
      }

      // Auto-print if enabled
      const shouldAutoPrint = localStorage.getItem('desktop_auto_print') !== 'false';
      if (shouldAutoPrint) {
        const defaultPrinter = localStorage.getItem('menufacil_default_printer');
        const kitchenPrinter = localStorage.getItem('menufacil_kitchen_printer');
        const tenantName = localStorage.getItem('menufacil_tenant_name') || 'MenuFacil';
        const paperWidth = parseInt(localStorage.getItem('menufacil_paper_width') || '80');
        const orderJson = orderJsonParaImpressao(order);

        if (defaultPrinter) {
          invoke('print_receipt', {
            orderJson,
            printerKey: defaultPrinter,
            tenantName,
            paperWidth,
          }).catch(() => {});
        }

        if (kitchenPrinter && kitchenPrinter !== defaultPrinter) {
          invoke('print_receipt', {
            orderJson,
            printerKey: kitchenPrinter,
            tenantName,
            paperWidth,
          }).catch(() => {});
        }
      }

      // Track pending orders for intermittent sound
      if (order.status === 'pending' && order.id) {
        pendingOrdersRef.current.add(order.id);
      }

      invalidarPedidos();
    },
    [updateOrderStatus],
  );

  const handleStatusUpdated = useCallback((data: { id?: string; status?: string }) => {
    const soundEnabled = localStorage.getItem('desktop_sound') !== 'false';
    if (soundEnabled) playStatusUpdateSound();

    // Remove from pending if no longer pending
    if (data.id && data.status !== 'pending') {
      pendingOrdersRef.current.delete(data.id);
    }

    invalidarPedidos();
  }, []);

  /** O aviso traz só id e número; a impressão e a confirmação precisam do pedido inteiro. */
  const handleOrderCreated = useCallback(
    async (data: { order_id?: string; order_number?: number }) => {
      if (!data.order_id) return;
      try {
        const order = await store
          .dispatch(api.endpoints.getOrder.initiate(data.order_id, { subscribe: false, forceRefetch: true }))
          .unwrap();
        handleNewOrder(order);
      } catch {
        // Sem o pedido completo, avisa sem imprimir.
        const soundEnabled = localStorage.getItem('desktop_sound') !== 'false';
        if (soundEnabled) playNewOrderSound();
        pendingOrdersRef.current.add(data.order_id);
        invalidarPedidos();
      }
    },
    [handleNewOrder],
  );

  // Handlers atualizados sem reconectar a cada render
  const handlersRef = useRef({ handleOrderCreated, handleStatusUpdated });
  handlersRef.current = { handleOrderCreated, handleStatusUpdated };

  useEffect(() => {
    if (!isAuthenticated || !tenantId) return;

    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const client = new Client({
      brokerURL: brokerUrl(),
      // A API confere o token só no CONNECT: a cada (re)conexão usa o token atual,
      // renovando antes se ele já venceu ou está para vencer.
      beforeConnect: async () => {
        let token = store.getState().auth.token;
        const restante = token ? segundosAteVencer(token) : null;
        if (token && restante !== null && restante < 30) {
          try {
            token = (await renovarSessao(store)) ?? token;
          } catch {
            // sem conexão: tenta com o que tem; o STOMP reconecta em 5 s
          }
        }
        client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      },
      reconnectDelay: 5_000,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
    });

    client.onConnect = () => {
      client.subscribe(`/topic/tenant/${tenantId}`, (message: IMessage) => {
        let envelope: TenantEnvelope;
        try {
          envelope = JSON.parse(message.body);
        } catch {
          console.warn('[WebSocket] mensagem inválida');
          return;
        }
        const data = toSnakeKeys(envelope.data ?? {}) as Record<string, any>;
        if (envelope.event === 'order:created') {
          void handlersRef.current.handleOrderCreated(data);
        } else if (envelope.event === 'order:updated') {
          handlersRef.current.handleStatusUpdated({ id: data.order_id, status: data.status });
        }
      });
      // Ao (re)conectar, busca o que mudou enquanto a conexão estava fora.
      invalidarPedidos();
    };

    client.onStompError = (frame) => {
      console.error('[WebSocket] erro STOMP', frame.headers['message']);
    };

    client.activate();
    clientRef.current = client;

    return () => {
      void client.deactivate();
      clientRef.current = null;
    };
  }, [isAuthenticated, tenantId]);

  // Intermittent sound for pending orders (every 5 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      const soundEnabled = localStorage.getItem('desktop_sound') !== 'false';
      if (soundEnabled && pendingOrdersRef.current.size > 0) {
        playNewOrderSound();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return clientRef;
}
