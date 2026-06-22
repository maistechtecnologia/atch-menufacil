import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  Clock,
  Check,
  Phone,
  MapPin,
  User,
  Package,
  Timer,
  TrendingUp,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import {
  useGetOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetOrderPerformanceStatsQuery,
} from '@/api/adminApi';
import { useSocket } from '@/hooks/useSocket';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/utils/formatPrice';
import { formatPhone } from '@/utils/formatPhone';
import { cn } from '@/utils/cn';

function getElapsedMinutes(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
}

function formatMinutes(minutes: number): string {
  if (minutes === 0) return '0min';
  if (minutes < 60) return `${minutes}min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

/** Urgency tier: 0 = ok, 1 = warning (≥30min), 2 = critical (≥45min) */
function urgencyTier(minutes: number): 0 | 1 | 2 {
  if (minutes >= 45) return 2;
  if (minutes >= 30) return 1;
  return 0;
}

export default function DeliveryTracker() {
  const [, setTick] = useState(0);

  const { data: orders = [], isLoading, refetch } = useGetOrdersQuery();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();
  const { data: perfStats } = useGetOrderPerformanceStatsQuery({ days: 7 });

  // Update timer every 15s so elapsed times stay live
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(interval);
  }, []);

  const handleRefetch = useCallback(() => { refetch(); }, [refetch]);
  useSocket({
    handlers: {
      'order:created': handleRefetch,
      'order:updated': handleRefetch,
    },
  });

  const activeDeliveries = useMemo(() =>
    orders
      .filter((o: any) => o.status === 'out_for_delivery')
      .sort((a: any, b: any) =>
        new Date(a.outForDeliveryAt || a.createdAt).getTime() -
        new Date(b.outForDeliveryAt || b.createdAt).getTime()
      ),
    [orders],
  );

  const recentDelivered = useMemo(() =>
    orders
      .filter((o: any) => o.status === 'delivered' && o.deliveredAt)
      .sort((a: any, b: any) => new Date(b.deliveredAt).getTime() - new Date(a.deliveredAt).getTime())
      .slice(0, 10),
    [orders],
  );

  const handleMarkDelivered = async (orderId: string) => {
    await updateStatus({ id: orderId, status: 'delivered' }).unwrap();
  };

  if (isLoading) return <ListPageSkeleton />;

  const avgDeliveryTime = perfStats?.avgDeliveryTime ?? 0;
  const totalDelivered = perfStats?.totalCompleted ?? 0;

  // Count urgency tiers for the live pulse indicator
  const criticalCount = activeDeliveries.filter((o: any) =>
    urgencyTier(getElapsedMinutes(o.outForDeliveryAt || o.createdAt)) === 2
  ).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-primary" />
            Rastreamento de Entregas
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Pedidos em rota — atualiza a cada 15s
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {criticalCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-red-50 text-red-700 border border-red-200 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              {criticalCount} atrasado{criticalCount > 1 ? 's' : ''}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200 rounded-full px-3 py-1">
            <Activity className="w-3 h-3" />
            {activeDeliveries.length} em rota
          </span>
        </div>
      </div>

      {/* ── Metric strip — single card with dividers, no card grid ── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-1">
              <Truck className="w-3.5 h-3.5" />
              Em Entrega
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {activeDeliveries.length}
            </p>
          </div>
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-1">
              <Clock className="w-3.5 h-3.5" />
              Tempo Médio
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {formatMinutes(avgDeliveryTime)}
            </p>
          </div>
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-1">
              <Zap className="w-3.5 h-3.5" />
              Mais Rápido
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {formatMinutes(perfStats?.fastestOrder ?? 0)}
            </p>
          </div>
          <div className="flex-1 px-5 py-4">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Entregues (7d)
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground">
              {totalDelivered}
            </p>
          </div>
        </div>
      </div>

      {/* ── Active Deliveries ── */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Em Entrega Agora</h2>
        </div>

        {activeDeliveries.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card px-6 py-14 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center mb-3">
              <Package className="w-6 h-6 text-primary-400" />
            </div>
            <p className="text-sm font-medium text-foreground mb-1">Nenhum pedido em rota</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Pedidos aparecerão aqui assim que forem enviados para entrega
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeDeliveries.map((order: any) => {
              const startTime = order.outForDeliveryAt || order.createdAt;
              const elapsed = getElapsedMinutes(startTime);
              const tier = urgencyTier(elapsed);

              return (
                <DeliveryCard
                  key={order.id}
                  order={order}
                  elapsed={elapsed}
                  tier={tier}
                  isUpdating={isUpdating}
                  onMarkDelivered={handleMarkDelivered}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* ── Recent Delivered ── */}
      {recentDelivered.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Entregues Recentemente</h2>
          </div>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">Pedido</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">Cliente</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">Entregador</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">Total</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">Tempo</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">Entregue em</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentDelivered.map((order: any) => {
                    const deliveryTime = order.outForDeliveryAt && order.deliveredAt
                      ? Math.round(
                          (new Date(order.deliveredAt).getTime() -
                            new Date(order.outForDeliveryAt).getTime()) /
                            60000
                        )
                      : null;

                    return (
                      <tr key={order.id} className="hover:bg-accent/50 transition-colors duration-100">
                        <td className="px-5 py-3">
                          <Link
                            to={`/admin/orders/${order.id}`}
                            className="text-sm font-semibold text-primary hover:underline"
                          >
                            #{order.orderNumber}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-sm text-foreground">
                          {order.customer?.name || '-'}
                        </td>
                        <td className="px-5 py-3 text-sm text-muted-foreground">
                          {order.deliveryPerson?.name || '-'}
                        </td>
                        <td className="px-5 py-3 text-sm font-semibold text-foreground tabular-nums">
                          {formatPrice(order.total || 0)}
                        </td>
                        <td className="px-5 py-3">
                          {deliveryTime !== null ? (
                            <Badge
                              variant={
                                deliveryTime > 45
                                  ? 'danger'
                                  : deliveryTime > 30
                                  ? 'warning'
                                  : 'success'
                              }
                            >
                              <Timer className="w-3 h-3" />
                              {formatMinutes(deliveryTime)}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-sm text-muted-foreground tabular-nums">
                          {order.deliveredAt
                            ? new Date(order.deliveredAt).toLocaleString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                timeZone: 'America/Sao_Paulo',
                              })
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}

// ─── Delivery Card ─────────────────────────────────────────────────────────────

interface DeliveryCardProps {
  order: any;
  elapsed: number;
  tier: 0 | 1 | 2;
  isUpdating: boolean;
  onMarkDelivered: (id: string) => void;
}

function DeliveryCard({ order, elapsed, tier, isUpdating, onMarkDelivered }: DeliveryCardProps) {
  const borderClass = tier === 2
    ? 'border-red-300 dark:border-red-700'
    : tier === 1
    ? 'border-amber-300 dark:border-amber-700'
    : 'border-border';

  const headerClass = tier === 2
    ? 'bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800'
    : tier === 1
    ? 'bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800'
    : 'bg-muted/50 border-b border-border';

  const timeBadgeVariant = tier === 2 ? 'danger' : tier === 1 ? 'warning' : 'info';

  return (
    <div className={cn('rounded-2xl border-2 bg-card overflow-hidden transition-shadow duration-150 hover:shadow-md', borderClass)}>
      {/* Card header — order number + elapsed */}
      <div className={cn('flex items-center justify-between px-4 py-3', headerClass)}>
        <Link
          to={`/admin/orders/${order.id}`}
          className="text-sm font-bold text-foreground hover:text-primary transition-colors"
        >
          #{order.orderNumber}
        </Link>
        <Badge variant={timeBadgeVariant} className="gap-1">
          {tier === 2 && <AlertTriangle className="w-3 h-3" />}
          <Timer className="w-3 h-3" />
          {formatMinutes(elapsed)}
        </Badge>
      </div>

      {/* Body */}
      <div className="px-4 py-3 space-y-3">
        {/* Customer */}
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="text-sm font-medium text-foreground flex-1 truncate">
            {order.customer?.name || 'Cliente'}
          </span>
          {order.customer?.phone && (
            <a
              href={`tel:${order.customer.phone}`}
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 shrink-0"
            >
              <Phone className="w-3 h-3" />
              {formatPhone(order.customer.phone)}
            </a>
          )}
        </div>

        {/* Address */}
        {order.addressSnapshot && (
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="text-sm text-muted-foreground leading-snug">
              <p className="text-foreground font-medium">
                {order.addressSnapshot.street}
                {order.addressSnapshot.number ? `, ${order.addressSnapshot.number}` : ''}
              </p>
              <p className="text-xs">
                {order.addressSnapshot.neighborhood}
                {order.addressSnapshot.city ? ` — ${order.addressSnapshot.city}` : ''}
              </p>
            </div>
          </div>
        )}

        {/* Items summary */}
        <div className="rounded-xl border border-border bg-muted/50 px-3 py-2.5">
          <div className="space-y-0.5 mb-2">
            {order.items?.slice(0, 3).map((item: any, idx: number) => (
              <p key={idx} className="text-xs text-muted-foreground truncate">
                <span className="font-semibold text-foreground">{item.quantity}×</span>{' '}
                {item.productName || item.product?.name}
              </p>
            ))}
            {order.items?.length > 3 && (
              <p className="text-xs text-muted-foreground">+{order.items.length - 3} mais</p>
            )}
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground">{order.items?.length || 0} item(s)</span>
            <span className="text-sm font-bold text-foreground tabular-nums">
              {formatPrice(order.total || 0)}
            </span>
          </div>
        </div>

        {/* Delivery person */}
        {order.deliveryPerson && (
          <div className="flex items-center gap-2 rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50 dark:bg-primary-900/20 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {order.deliveryPerson.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatPhone(order.deliveryPerson.phone)}
                {order.deliveryPerson.vehicle ? ` · ${order.deliveryPerson.vehicle}` : ''}
              </p>
            </div>
            <a
              href={`tel:${order.deliveryPerson.phone}`}
              className="p-1.5 rounded-lg bg-primary-100 dark:bg-primary-900/40 text-primary hover:bg-primary-200 dark:hover:bg-primary-900/60 transition-colors shrink-0"
              title="Ligar para entregador"
            >
              <Phone className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Action */}
        <Button
          className="w-full"
          onClick={() => onMarkDelivered(order.id)}
          disabled={isUpdating}
          loading={isUpdating}
        >
          <Check className="w-4 h-4" />
          Marcar como Entregue
        </Button>
      </div>
    </div>
  );
}
