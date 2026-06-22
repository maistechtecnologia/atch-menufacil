import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bike,
  Package,
  MapPin,
  Phone,
  User,
  Clock,
  CheckCircle2,
  Navigation,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  X,
  Calendar,
  Filter,
  DollarSign,
} from 'lucide-react';
import {
  useGetOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetDeliveryPersonsQuery,
} from '@/api/adminApi';
import { useSocket } from '@/hooks/useSocket';
import { useAppSelector } from '@/store/hooks';
import { formatPrice } from '@/utils/formatPrice';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

/** Parse date ensuring UTC interpretation (server returns UTC without Z suffix) */
function parseUTC(dateStr: string): Date {
  if (!dateStr) return new Date();
  if (dateStr.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(dateStr)) {
    return new Date(dateStr);
  }
  return new Date(dateStr + 'Z');
}

function getTimeSince(dateStr: string): { text: string; minutes: number } {
  const now = new Date();
  const created = parseUTC(dateStr);
  const diffMs = now.getTime() - created.getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return { text: 'agora', minutes: 0 };
  if (diffMin < 60) return { text: `${diffMin}min`, minutes: diffMin };
  const h = Math.floor(diffMin / 60);
  return { text: `${h}h ${diffMin % 60}min`, minutes: diffMin };
}

function calcCommission(order: any, dp: any): number {
  let total = 0;
  if (dp && dp.commissionType !== 'none' && dp.commissionValue) {
    const val = Number(dp.commissionValue);
    if (dp.commissionType === 'fixed') total += val;
    else if (dp.commissionType === 'percent') total += (Number(order.total || 0) * val) / 100;
  }
  if (dp?.receivesDeliveryFee && order.deliveryFee) {
    total += Number(order.deliveryFee);
  }
  return total;
}

function formatDateKey(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const dStr = d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const todayStr = today.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const yesterdayStr = yesterday.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

  if (dStr === todayStr) return 'Hoje';
  if (dStr === yesterdayStr) return 'Ontem';
  return d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
}

export default function MyDeliveries() {
  const [, setTick] = useState(0);
  const [showCompleted, setShowCompleted] = useState(false);
  const [dateFilter, setDateFilter] = useState('');
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null);

  const currentUser = useAppSelector((s) => s.adminAuth.user);

  const { data: orders = [], isLoading, refetch } = useGetOrdersQuery();
  const { data: deliveryPersons = [] } = useGetDeliveryPersonsQuery();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  const myDeliveryPerson = deliveryPersons.find(
    (dp: any) => dp.userId && dp.userId === currentUser?.id,
  );

  const hasCommission =
    myDeliveryPerson &&
    myDeliveryPerson.commissionType !== 'none' &&
    Number(myDeliveryPerson.commissionValue) > 0;

  const myOrders = orders.filter(
    (o: any) =>
      o.deliveryPersonId &&
      myDeliveryPerson &&
      o.deliveryPersonId === myDeliveryPerson.id,
  );

  const activeDeliveries = myOrders.filter((o: any) =>
    ['ready', 'out_for_delivery'].includes(o.status),
  );
  const completedDeliveries = myOrders
    .filter((o: any) => o.status === 'delivered')
    .slice(0, 50);

  const earnings = useMemo(() => {
    if (!hasCommission) return null;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const todayDeliveries = completedDeliveries.filter((o: any) => {
      const d = parseUTC(o.deliveredAt || o.updatedAt || o.createdAt);
      return d >= todayStart;
    });

    const todayEarnings = todayDeliveries.reduce(
      (sum: number, o: any) => sum + calcCommission(o, myDeliveryPerson),
      0,
    );
    const totalEarnings = completedDeliveries.reduce(
      (sum: number, o: any) => sum + calcCommission(o, myDeliveryPerson),
      0,
    );

    return {
      todayCount: todayDeliveries.length,
      todayEarnings,
      totalCount: completedDeliveries.length,
      totalEarnings,
    };
  }, [completedDeliveries, hasCommission, myDeliveryPerson]);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRefetch = useCallback(() => { refetch(); }, [refetch]);

  useSocket({
    handlers: {
      'order:created': handleRefetch,
      'order:updated': handleRefetch,
    },
  });

  const handleStartDelivery = async (orderId: string) => {
    await updateStatus({ id: orderId, status: 'out_for_delivery' });
  };

  const handleCompleteDelivery = async (orderId: string) => {
    await updateStatus({ id: orderId, status: 'delivered' });
    setConfirmingOrderId(null);
  };

  if (isLoading) return <ListPageSkeleton />;

  // ── Not linked to a delivery person ──────────────────────────────────────────
  if (!myDeliveryPerson) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Bike className="w-8 h-8 text-muted-foreground/40" />
        </div>
        <h2 className="text-base font-semibold text-foreground mb-1">
          Entregador não vinculado
        </h2>
        <p className="text-sm text-muted-foreground max-w-sm">
          Seu usuário ainda não está vinculado a um cadastro de entregador.
          Peça ao administrador para vincular seu acesso.
        </p>
      </div>
    );
  }

  // ── Filter + group completed deliveries ───────────────────────────────────────
  const filteredCompleted = dateFilter
    ? completedDeliveries.filter((o: any) => {
        const d = new Date(o.deliveredAt || o.createdAt);
        return d.toISOString().slice(0, 10) === dateFilter;
      })
    : completedDeliveries;

  const grouped: Record<string, any[]> = {};
  for (const order of filteredCompleted) {
    const key = formatDateKey(order.deliveredAt || order.createdAt);
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(order);
  }
  const dateKeys = Object.keys(grouped);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Bike className="w-5 h-5 text-primary" />
            Minhas Entregas
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Olá, {myDeliveryPerson.name}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-center px-4 py-2 rounded-xl border border-border bg-card">
            <p className="text-lg font-bold text-primary tabular-nums">{activeDeliveries.length}</p>
            <p className="text-[10px] text-muted-foreground font-medium">ativas</p>
          </div>
          <div className="text-center px-4 py-2 rounded-xl border border-border bg-card">
            <p className="text-lg font-bold text-foreground tabular-nums">{completedDeliveries.length}</p>
            <p className="text-[10px] text-muted-foreground font-medium">entregues</p>
          </div>
        </div>
      </div>

      {/* ── Earnings strip — only when commission is configured ── */}
      {hasCommission && earnings && (
        <div className="rounded-2xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-primary-200 dark:border-primary-800">
            <DollarSign className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-primary-800 dark:text-primary-300">
              Seus Ganhos
            </span>
            <span className="ml-auto text-xs text-primary-600 dark:text-primary-400 font-medium">
              {myDeliveryPerson.commissionType === 'fixed'
                ? `${formatPrice(Number(myDeliveryPerson.commissionValue))} por entrega`
                : `${myDeliveryPerson.commissionValue}% por pedido`}
            </span>
          </div>
          <div className="flex divide-x divide-primary-200 dark:divide-primary-800">
            <div className="flex-1 px-5 py-4">
              <span className="text-xs font-semibold text-primary-700 dark:text-primary-400 flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5" />
                Hoje
              </span>
              <p className="text-2xl font-bold tabular-nums text-primary-800 dark:text-primary-200">
                {formatPrice(earnings.todayEarnings)}
              </p>
              <p className="text-xs text-primary-600 dark:text-primary-400 mt-0.5">
                {earnings.todayCount} entrega{earnings.todayCount !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex-1 px-5 py-4">
              <span className="text-xs font-semibold text-primary-700 dark:text-primary-400 flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Total
              </span>
              <p className="text-2xl font-bold tabular-nums text-primary-800 dark:text-primary-200">
                {formatPrice(earnings.totalEarnings)}
              </p>
              <p className="text-xs text-primary-600 dark:text-primary-400 mt-0.5">
                {earnings.totalCount} entrega{earnings.totalCount !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Active Deliveries ── */}
      {activeDeliveries.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-14 flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center mb-3">
            <Package className="w-6 h-6 text-primary-400" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">Nenhuma entrega ativa</p>
          <p className="text-xs text-muted-foreground max-w-xs">
            Quando pedidos forem atribuídos a você, aparecerão aqui
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeDeliveries.map((order: any) => {
            const time = order.readyAt
              ? getTimeSince(order.readyAt)
              : order.createdAt
              ? getTimeSince(order.createdAt)
              : { text: '—', minutes: 0 };
            const isOutForDelivery = order.status === 'out_for_delivery';
            const commission = hasCommission ? calcCommission(order, myDeliveryPerson) : 0;
            const customerPhone = order.customer?.phone || order.addressSnapshot?.phone;

            return (
              <ActiveOrderCard
                key={order.id}
                order={order}
                time={time}
                isOutForDelivery={isOutForDelivery}
                commission={commission}
                customerPhone={customerPhone}
                isUpdating={isUpdating}
                onStart={() => handleStartDelivery(order.id)}
                onComplete={() => setConfirmingOrderId(order.id)}
              />
            );
          })}
        </div>
      )}

      {/* ── Confirm delivery modal ── */}
      {confirmingOrderId && (() => {
        const order = activeDeliveries.find((o: any) => o.id === confirmingOrderId);
        if (!order) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setConfirmingOrderId(null)}
            />
            <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-scale-in">
              {/* Modal header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Confirmar Entrega</h3>
                    <p className="text-xs text-muted-foreground">
                      Pedido #{order.orderNumber || order.id?.slice(0, 6)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setConfirmingOrderId(null)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:bg-accent transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal body */}
              <div className="px-5 py-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Confirme que a entrega para{' '}
                  <strong className="text-foreground">
                    {order.customer?.name || 'o cliente'}
                  </strong>{' '}
                  foi realizada com sucesso.
                </p>

                <div className="rounded-xl border border-border bg-muted/50 p-3 mb-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-medium text-foreground">
                      {order.customer?.name || 'Cliente'}
                    </span>
                  </div>
                  {order.addressSnapshot && (
                    <div className="flex items-start gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-muted-foreground">
                        {order.addressSnapshot.street}, {order.addressSnapshot.number}
                        {order.addressSnapshot.complement
                          ? ` — ${order.addressSnapshot.complement}`
                          : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-bold text-foreground tabular-nums">
                      {formatPrice(order.total || 0)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setConfirmingOrderId(null)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => handleCompleteDelivery(order.id)}
                    disabled={isUpdating}
                    loading={isUpdating}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirmar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Completed Deliveries — Grouped by Date ── */}
      {completedDeliveries.length > 0 && (
        <section className="pt-2">
          {/* Section toggle header */}
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => setShowCompleted(!showCompleted)}
              className="flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-primary" />
              Entregas Concluídas ({filteredCompleted.length})
              {showCompleted ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showCompleted && (
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-border bg-card text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {dateFilter && (
                  <button
                    onClick={() => setDateFilter('')}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {showCompleted && (
            <div className="space-y-5">
              {dateKeys.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  Nenhuma entrega nesta data.
                </p>
              ) : (
                dateKeys.map((dateKey) => {
                  const dayOrders = grouped[dateKey];
                  const dayEarnings = dayOrders.reduce(
                    (sum: number, o: any) => sum + calcCommission(o, myDeliveryPerson),
                    0,
                  );
                  const firstOrder = dayOrders[0];
                  const label = formatDateLabel(firstOrder.deliveredAt || firstOrder.createdAt);

                  return (
                    <div key={dateKey}>
                      {/* Day header */}
                      <div className="flex items-center justify-between mb-2 px-1">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-xs font-bold text-foreground">{label}</span>
                          <span className="text-xs text-muted-foreground">
                            · {dayOrders.length} entrega{dayOrders.length > 1 ? 's' : ''}
                          </span>
                        </div>
                        {dayEarnings > 0 && (
                          <Badge variant="success" className="text-[10px] font-bold">
                            +{formatPrice(dayEarnings)}
                          </Badge>
                        )}
                      </div>

                      {/* Day order rows */}
                      <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border">
                        {dayOrders.map((order: any) => {
                          const commission = calcCommission(order, myDeliveryPerson);
                          return (
                            <div
                              key={order.id}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors duration-100"
                            >
                              <div className="w-7 h-7 rounded-lg bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-foreground">
                                  #{order.orderNumber}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {order.customer?.name || 'Cliente'}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-sm font-bold text-foreground tabular-nums">
                                  {formatPrice(order.total || 0)}
                                </p>
                                {commission > 0 && (
                                  <p className="text-[10px] font-bold text-primary tabular-nums">
                                    +{formatPrice(commission)}
                                  </p>
                                )}
                                {order.deliveredAt && (
                                  <p className="text-[10px] text-muted-foreground tabular-nums">
                                    {new Date(order.deliveredAt).toLocaleTimeString('pt-BR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      timeZone: 'America/Sao_Paulo',
                                    })}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// ─── Active Order Card ──────────────────────────────────────────────────────────

interface ActiveOrderCardProps {
  order: any;
  time: { text: string; minutes: number };
  isOutForDelivery: boolean;
  commission: number;
  customerPhone: string | undefined;
  isUpdating: boolean;
  onStart: () => void;
  onComplete: () => void;
}

function ActiveOrderCard({
  order,
  time,
  isOutForDelivery,
  commission,
  customerPhone,
  isUpdating,
  onStart,
  onComplete,
}: ActiveOrderCardProps) {
  const isOverdue = time.minutes >= 30;

  return (
    <div
      className={cn(
        'rounded-2xl border-2 bg-card overflow-hidden transition-shadow duration-150 hover:shadow-md',
        isOutForDelivery
          ? 'border-primary-200 dark:border-primary-800'
          : 'border-amber-200 dark:border-amber-700',
      )}
    >
      {/* Status bar */}
      <div
        className={cn(
          'flex items-center justify-between px-4 py-3 border-b',
          isOutForDelivery
            ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700',
        )}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
              isOutForDelivery
                ? 'bg-primary-100 dark:bg-primary-900/40'
                : 'bg-amber-100 dark:bg-amber-900/40',
            )}
          >
            {isOutForDelivery ? (
              <Navigation className="w-4 h-4 text-primary" />
            ) : (
              <Package className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">
              Pedido #{order.orderNumber || order.id?.slice(0, 6)}
            </p>
            <p
              className={cn(
                'text-xs font-semibold',
                isOutForDelivery
                  ? 'text-primary dark:text-primary-400'
                  : 'text-amber-600 dark:text-amber-400',
              )}
            >
              {isOutForDelivery ? 'Em rota de entrega' : 'Pronto para retirar'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {commission > 0 && (
            <Badge variant="success" className="font-bold text-[11px]">
              +{formatPrice(commission)}
            </Badge>
          )}
          <span
            className={cn(
              'text-sm font-bold tabular-nums',
              isOverdue
                ? 'text-red-600 dark:text-red-400'
                : time.minutes >= 15
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-muted-foreground',
            )}
          >
            <Clock className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
            {time.text}
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="px-4 py-3 space-y-3">
        {/* Customer — prominent */}
        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/50 px-3 py-2.5">
          <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground truncate">
              {order.customer?.name || 'Cliente'}
            </p>
            {customerPhone && (
              <p className="text-xs text-muted-foreground tabular-nums">{customerPhone}</p>
            )}
          </div>
          {customerPhone && (
            <a
              href={`tel:${customerPhone}`}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary-dark active:scale-95 transition-all duration-150 shrink-0"
              title="Ligar para o cliente"
            >
              <Phone className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Address */}
        {order.addressSnapshot && (
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/50 px-3 py-2.5">
            <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            <div className="text-sm leading-snug">
              <p className="font-semibold text-foreground">
                {order.addressSnapshot.street}, {order.addressSnapshot.number}
              </p>
              {order.addressSnapshot.complement && (
                <p className="text-xs text-muted-foreground">{order.addressSnapshot.complement}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {order.addressSnapshot.neighborhood} — {order.addressSnapshot.city}
              </p>
              {order.addressSnapshot.reference && (
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mt-1">
                  Ref: {order.addressSnapshot.reference}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Items + total */}
        <div className="rounded-xl border border-border bg-muted/50 px-3 py-2.5">
          <div className="space-y-1 mb-2">
            {order.items?.slice(0, 5).map((item: any, idx: number) => (
              <div key={idx} className="flex items-center text-sm">
                <span className="font-bold text-foreground w-7 shrink-0">
                  {item.quantity}×
                </span>
                <span className="text-muted-foreground truncate">
                  {item.productName || item.product?.name}
                </span>
              </div>
            ))}
            {order.items?.length > 5 && (
              <p className="text-xs text-muted-foreground">
                + {order.items.length - 5} item(ns)
              </p>
            )}
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div className="text-xs text-muted-foreground">
              {order.paymentMethod && (
                <>
                  {order.paymentMethod === 'cash'
                    ? 'Dinheiro'
                    : order.paymentMethod === 'card'
                    ? 'Cartão'
                    : order.paymentMethod === 'pix'
                    ? 'PIX'
                    : order.paymentMethod}
                  {order.paymentMethod === 'cash' && order.changeFor
                    ? ` · troco p/ ${formatPrice(order.changeFor)}`
                    : ''}
                </>
              )}
            </div>
            <span className="text-sm font-bold text-foreground tabular-nums">
              {formatPrice(order.total || 0)}
            </span>
          </div>
        </div>

        {/* Action button */}
        {isOutForDelivery ? (
          <Button className="w-full" size="lg" onClick={onComplete} disabled={isUpdating} loading={isUpdating}>
            <CheckCircle2 className="w-5 h-5" />
            Confirmar Entrega
          </Button>
        ) : (
          <Button
            className="w-full"
            size="lg"
            variant="secondary"
            onClick={onStart}
            disabled={isUpdating}
            loading={isUpdating}
          >
            <Navigation className="w-5 h-5" />
            Saiu para Entrega
          </Button>
        )}
      </div>
    </div>
  );
}

