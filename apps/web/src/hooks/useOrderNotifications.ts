import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import {
  addToast,
  selectNotificationSettings,
  addPendingOrder,
  removePendingOrder,
  selectPendingOrderIds,
} from '@/store/slices/notificationSlice';
import {
  playNewOrderSound,
  playOutForDeliverySound,
  playDeliveredSound,
} from '@/utils/notificationSounds';
import { baseApi } from '@/api/baseApi';
import { useSocket } from './useSocket';

/**
 * Eventos publicados pelo backend Java via {@code WebSocketService.notifyTenant}.
 * Match com o envelope {@code {event, data}}.
 */
const ORDER_EVENTS = {
  CREATED: 'order:created',
  UPDATED: 'order:updated',
} as const;

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  preparing: 'Em preparo',
  ready: 'Pronto',
  out_for_delivery: 'Saiu para entrega',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

/**
 * Hook do painel admin: assina o topico STOMP do tenant e dispara
 * sons, toasts e push notifications para eventos de pedido.
 *
 * Conecta via {@link useSocket} (STOMP/SockJS), validado por JWT no backend.
 */
export function useOrderNotifications() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(selectNotificationSettings);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const handleNewOrder = useCallback(
    (order: any) => {
      const s = settingsRef.current;

      dispatch(
        addToast({
          id: `order-new-${order.id}-${Date.now()}`,
          type: 'new_order',
          title: `Novo Pedido #${order.orderNumber}`,
          message: `${order.customer?.name || 'Cliente'} - ${formatCurrency(order.total ?? 0)}`,
          orderId: order.id ?? order.orderId,
          orderNumber: order.orderNumber,
          timestamp: Date.now(),
        }),
      );

      if (s.soundEnabled && s.soundNewOrder) playNewOrderSound();
      if ((order.status ?? 'pending') === 'pending') {
        dispatch(addPendingOrder(order.id ?? order.orderId));
      }

      if (s.pushEnabled && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`Novo Pedido #${order.orderNumber}`, {
          body: `${order.customer?.name || 'Cliente'} - ${formatCurrency(order.total ?? 0)}`,
          icon: '/favicon.ico',
          tag: `order-${order.id ?? order.orderId}`,
        });
      }

      dispatch(baseApi.util.invalidateTags(['Orders']));
    },
    [dispatch],
  );

  const handleStatusUpdate = useCallback(
    (order: any) => {
      const s = settingsRef.current;
      const status = order.status;
      const statusLabel = STATUS_LABELS[status] || status;
      const orderId = order.id ?? order.orderId;

      if (status !== 'pending') dispatch(removePendingOrder(orderId));

      dispatch(
        addToast({
          id: `order-status-${orderId}-${Date.now()}`,
          type: 'statusUpdate',
          title: `Pedido #${order.orderNumber}`,
          message: `Status: ${statusLabel}`,
          orderId,
          orderNumber: order.orderNumber,
          status,
          timestamp: Date.now(),
        }),
      );

      if (s.soundEnabled) {
        if (status === 'out_for_delivery' && s.soundOutForDelivery) playOutForDeliverySound();
        else if (status === 'delivered' && s.soundDelivered) playDeliveredSound();
      }

      if (s.pushEnabled && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`Pedido #${order.orderNumber} - ${statusLabel}`, {
          body: `Status atualizado para: ${statusLabel}`,
          icon: '/favicon.ico',
          tag: `order-${orderId}`,
        });
      }

      dispatch(baseApi.util.invalidateTags(['Orders']));
    },
    [dispatch],
  );

  const handlers = useMemo(
    () => ({
      [ORDER_EVENTS.CREATED]: handleNewOrder,
      [ORDER_EVENTS.UPDATED]: handleStatusUpdate,
    }),
    [handleNewOrder, handleStatusUpdate],
  );

  useSocket({ handlers });

  // Loop intermitente de som para pedidos pendentes (5s).
  const pendingOrderIds = useAppSelector(selectPendingOrderIds);
  const pendingRef = useRef(pendingOrderIds);
  pendingRef.current = pendingOrderIds;

  useEffect(() => {
    if (pendingOrderIds.length === 0) return;
    const interval = setInterval(() => {
      const s = settingsRef.current;
      if (s.soundEnabled && s.soundNewOrder && pendingRef.current.length > 0) {
        playNewOrderSound();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [pendingOrderIds.length]);

  const requestPushPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }, []);

  return { requestPushPermission };
}
