import { useMemo, useCallback, useState, useEffect } from 'react';
import {
  Truck,
  Package,
  Volume2,
  VolumeX,
  Gauge,
  MapPin,
  Clock,
  ChefHat,
  Check,
  X,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  History,
} from 'lucide-react';
import {
  useGetOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetDeliveryPersonsQuery,
  useAssignDeliveryPersonMutation,
} from '@/api/adminApi';
import { useSocket } from '@/hooks/useSocket';
import { useNotify } from '@/hooks/useNotify';
import { Skeleton } from '@/components/ui/Skeleton';
import { printOrderReceipt } from '@/utils/printOrderReceipt';
import { cn } from '@/utils/cn';

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseUTC(dateStr: string): Date {
  if (!dateStr) return new Date();
  if (dateStr.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(dateStr)) return new Date(dateStr);
  return new Date(dateStr + 'Z');
}

function getElapsedMinutes(dateStr: string): number {
  return Math.max(0, Math.floor((Date.now() - parseUTC(dateStr).getTime()) / 60000));
}

function formatMinutes(minutes: number): string {
  if (minutes === 0) return '0 min';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

function getCardTitle(order: any): string {
  if (order.orderType === 'dine_in' && order.table?.number) return `Mesa ${String(order.table.number).padStart(2, '0')}`;
  return order.customer?.name || `#${order.orderNumber || order.id?.slice(-4)}`;
}

function getOrderTypeLabel(order: any): string {
  if (order.orderType === 'dine_in') return 'QR Code';
  if (order.orderType === 'delivery') return 'Delivery';
  if (order.orderType === 'pickup') return 'Retirada';
  return 'Pedido';
}

/** Aging tier: 0=fresh, 1=warm, 2=hot, 3=critical */
function agingTier(minutes: number, status: string): 0 | 1 | 2 | 3 {
  if (status === 'ready') return 0; // ready tickets don't age-warn
  if (minutes >= 30) return 3;
  if (minutes >= 20) return 2;
  if (minutes >= 10) return 1;
  return 0;
}

// ─── Live Timer Hook ────────────────────────────────────────────────────────

function useLiveTimer() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);
}

// ─── TMA Bar ────────────────────────────────────────────────────────────────

function TMABar({ orders }: { orders: any[] }) {
  const tma = useMemo(() => {
    const active = orders.filter((o: any) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status));
    if (active.length === 0) return { avg: 0, count: 0, oldest: 0 };
    let total = 0, oldest = 0;
    for (const o of active) {
      const mins = getElapsedMinutes(o.createdAt);
      total += mins;
      if (mins > oldest) oldest = mins;
    }
    return { avg: Math.round(total / active.length), count: active.length, oldest };
  }, [orders]);

  const tmaColor =
    tma.avg <= 10 ? 'text-primary' :
    tma.avg <= 20 ? 'text-blue-600' :
    tma.avg <= 30 ? 'text-amber-600' :
    'text-red-600';

  const oldestColor = tma.oldest >= 30 ? 'text-red-600' : tma.oldest >= 20 ? 'text-amber-600' : 'text-foreground';

  if (tma.count === 0) return null;

  return (
    <div className="flex items-center gap-5 px-4 py-2.5 bg-card rounded-xl border border-border text-sm">
      <div className="flex items-center gap-2">
        <Gauge className={cn('w-4 h-4', tmaColor)} />
        <span className="text-xs font-semibold text-muted-foreground">TMA</span>
        <span className={cn('text-sm font-bold tabular-nums', tmaColor)}>{formatMinutes(tma.avg)}</span>
      </div>
      <div className="w-px h-4 bg-border" />
      <span className="text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{tma.count}</span> ativos
      </span>
      <span className="text-xs text-muted-foreground">
        Mais antigo:{' '}
        <span className={cn('font-semibold', oldestColor)}>{formatMinutes(tma.oldest)}</span>
      </span>
    </div>
  );
}

// ─── Timer Badge ─────────────────────────────────────────────────────────────

function TimerBadge({ minutes, status }: { minutes: number; status: string }) {
  const tier = agingTier(minutes, status);
  const cls =
    tier === 3 ? 'bg-red-100 text-red-700' :
    tier === 2 ? 'bg-amber-100 text-amber-700' :
    tier === 1 ? 'bg-amber-50 text-amber-600' :
    'bg-muted text-muted-foreground';

  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums', cls)}>
      {tier >= 2 && <AlertTriangle className="w-3 h-3" />}
      <Clock className={cn('w-3 h-3', tier < 2 && 'opacity-60')} />
      {formatMinutes(minutes)}
    </span>
  );
}

// ─── KDS Ticket Card ─────────────────────────────────────────────────────────

function KDSCard({
  order,
  onStart,
  onFinish,
  isUpdating,
  checkedItems,
  onToggleItem,
}: {
  order: any;
  onStart?: () => void;
  onFinish?: () => void;
  isUpdating: boolean;
  checkedItems: Set<number>;
  onToggleItem: (orderId: string, itemIndex: number) => void;
}) {
  const minutes = getElapsedMinutes(order.createdAt);
  const tier = agingTier(minutes, order.status);
  const title = getCardTitle(order);
  const typeLabel = getOrderTypeLabel(order);
  const itemCount = order.items?.length || 0;
  const isPending = order.status === 'pending' || order.status === 'confirmed';
  const isPreparing = order.status === 'preparing';
  const isReady = order.status === 'ready';

  // Card accent by aging tier (admin green token scale only)
  const accentBorder =
    tier === 3 ? 'border-red-400' :
    tier === 2 ? 'border-amber-400' :
    isReady ? 'border-primary' :
    isPreparing ? 'border-blue-400' :
    'border-border';

  const headerBg =
    tier === 3 ? 'bg-red-50' :
    tier === 2 ? 'bg-amber-50' :
    isReady ? 'bg-primary-50' :
    isPreparing ? 'bg-blue-50' :
    'bg-muted/40';

  const allChecked = itemCount > 0 && Array.from({ length: itemCount }, (_, i) => i).every((i) => checkedItems.has(i));

  return (
    <div
      className={cn(
        'rounded-2xl border-2 bg-card overflow-hidden flex flex-col',
        'transition-shadow duration-200 hover:shadow-md',
        'motion-reduce:transition-none',
        accentBorder,
      )}
    >
      {/* ── Header strip ── */}
      <div className={cn('px-4 py-3 flex items-start justify-between gap-2', headerBg)}>
        <div className="min-w-0">
          <p className="text-base font-bold text-foreground truncate leading-tight">{title}</p>
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
            <span className="text-[11px] text-muted-foreground font-medium">{typeLabel}</span>
            <span className="text-[11px] text-muted-foreground/60">·</span>
            <span className="text-[11px] text-muted-foreground font-medium">
              {itemCount} {itemCount === 1 ? 'item' : 'itens'}
            </span>
            {order.customer?.name && order.orderType !== 'dine_in' && (
              <>
                <span className="text-[11px] text-muted-foreground/60">·</span>
                <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">{order.customer.name}</span>
              </>
            )}
          </div>
        </div>
        <TimerBadge minutes={minutes} status={order.status} />
      </div>

      {/* ── Items list ── */}
      <div className="flex-1 px-4 py-3 space-y-2">
        {order.items?.map((item: any, idx: number) => {
          const name = item.productName || item.product?.name || 'Produto';
          const variation = item.variationName || item.variation?.name;
          const extras = item.extras?.filter((e: any) => e.extraName || e.name) || [];
          const isChecked = checkedItems.has(idx);

          return (
            <div key={idx} className="flex items-start gap-2.5">
              {isPreparing && (
                <button
                  onClick={() => onToggleItem(order.id, idx)}
                  aria-label={isChecked ? 'Desmarcar item' : 'Marcar item como pronto'}
                  className={cn(
                    'mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0',
                    'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    isChecked
                      ? 'bg-primary border-primary'
                      : 'border-gray-300 hover:border-primary/60 bg-white',
                  )}
                >
                  {isChecked && <Check className="w-3 h-3 text-white" />}
                </button>
              )}
              <div className={cn('flex-1 min-w-0', isChecked && 'opacity-40')}>
                <p className={cn('text-sm font-semibold text-foreground', isChecked && 'line-through')}>
                  {item.quantity}× {name}
                </p>
                {variation && (
                  <p className="text-xs text-muted-foreground mt-0.5 pl-3">· {variation}</p>
                )}
                {extras.map((e: any, i: number) => (
                  <p key={i} className="text-xs text-muted-foreground pl-3">· {e.extraName || e.name}</p>
                ))}
                {item.notes && (
                  <p className="text-xs font-medium text-amber-700 pl-3 mt-0.5">
                    Obs: {item.notes}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Order notes ── */}
      {order.notes && (
        <div className="mx-4 mb-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-xs font-semibold text-amber-800">Obs: {order.notes}</p>
        </div>
      )}

      {/* ── Delivery address ── */}
      {order.orderType === 'delivery' && order.addressSnapshot && (
        <div className="mx-4 mb-2 flex items-start gap-1.5 text-xs text-muted-foreground">
          <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
          <span>
            {order.addressSnapshot.street}
            {order.addressSnapshot.number ? `, ${order.addressSnapshot.number}` : ''}
            {order.addressSnapshot.neighborhood ? ` - ${order.addressSnapshot.neighborhood}` : ''}
          </span>
        </div>
      )}

      {/* ── Action footer ── */}
      <div className="px-4 pb-4 pt-2">
        {isPending && onStart && (
          <button
            onClick={onStart}
            disabled={isUpdating}
            className={cn(
              'w-full h-11 rounded-xl font-semibold text-sm',
              'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800',
              'transition-colors duration-150 active:scale-[0.98]',
              'disabled:opacity-50 disabled:pointer-events-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
              'motion-reduce:transition-none motion-reduce:active:scale-100',
            )}
          >
            {isUpdating ? 'Iniciando…' : 'Iniciar preparo'}
          </button>
        )}
        {isPreparing && onFinish && (
          <button
            onClick={onFinish}
            disabled={isUpdating}
            className={cn(
              'w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2',
              allChecked
                ? 'bg-primary text-white hover:bg-primary-dark active:bg-primary-dark'
                : tier >= 2
                  ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-300'
                  : 'bg-primary-100 text-primary-700 hover:bg-primary-200 border border-primary-200',
              'transition-colors duration-150 active:scale-[0.98]',
              'disabled:opacity-50 disabled:pointer-events-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              'motion-reduce:transition-none motion-reduce:active:scale-100',
            )}
          >
            {tier >= 3 && <AlertTriangle className="w-4 h-4 shrink-0" />}
            {isUpdating ? 'Finalizando…' : 'Marcar como pronto'}
          </button>
        )}
        {isReady && (
          <div className="flex items-center justify-center gap-1.5 h-9 text-primary text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Aguardando retirada
          </div>
        )}
      </div>
    </div>
  );
}

// ─── KDS Column ──────────────────────────────────────────────────────────────

type ColumnDef = {
  id: string;
  label: string;
  statuses: string[];
  accent: string;
  headerBg: string;
  countBg: string;
  emptyIcon: typeof Package;
  emptyText: string;
};

const COLUMNS: ColumnDef[] = [
  {
    id: 'incoming',
    label: 'Novo',
    statuses: ['pending', 'confirmed'],
    accent: 'border-blue-300',
    headerBg: 'bg-blue-50',
    countBg: 'bg-blue-100 text-blue-700',
    emptyIcon: Package,
    emptyText: 'Nenhum pedido novo',
  },
  {
    id: 'preparing',
    label: 'Preparando',
    statuses: ['preparing'],
    accent: 'border-amber-300',
    headerBg: 'bg-amber-50',
    countBg: 'bg-amber-100 text-amber-700',
    emptyIcon: ChefHat,
    emptyText: 'Nada em preparo',
  },
  {
    id: 'ready',
    label: 'Pronto',
    statuses: ['ready'],
    accent: 'border-primary-300',
    headerBg: 'bg-primary-50',
    countBg: 'bg-primary-100 text-primary-700',
    emptyIcon: CheckCircle2,
    emptyText: 'Nenhum pedido pronto',
  },
];

function KDSColumn({
  col,
  orders,
  isUpdating,
  checkedItems,
  onToggleItem,
  onStart,
  onFinish,
}: {
  col: ColumnDef;
  orders: any[];
  isUpdating: string | null;
  checkedItems: Record<string, Set<number>>;
  onToggleItem: (orderId: string, itemIndex: number) => void;
  onStart: (id: string) => void;
  onFinish: (id: string) => void;
}) {
  return (
    <div className="flex flex-col min-h-0">
      {/* Column header */}
      <div className={cn('flex items-center justify-between px-4 py-3 rounded-xl mb-3 border', col.headerBg, col.accent)}>
        <span className="text-sm font-bold text-foreground">{col.label}</span>
        <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full tabular-nums', col.countBg)}>
          {orders.length}
        </span>
      </div>

      {/* Cards */}
      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground/50 border-2 border-dashed border-border rounded-2xl">
          <col.emptyIcon className="w-8 h-8" />
          <p className="text-xs font-medium text-center leading-relaxed">{col.emptyText}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order: any) => (
            <KDSCard
              key={order.id}
              order={order}
              isUpdating={isUpdating === order.id}
              checkedItems={checkedItems[order.id] || new Set()}
              onToggleItem={onToggleItem}
              onStart={col.statuses.includes('pending') || col.statuses.includes('confirmed') ? () => onStart(order.id) : undefined}
              onFinish={col.statuses.includes('preparing') ? () => onFinish(order.id) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── KDS Loading Skeleton ─────────────────────────────────────────────────────

function KDSSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-6 h-6 rounded-md" />
          <Skeleton className="h-7 w-28" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl" />
      </div>
      {/* TMA bar */}
      <Skeleton className="h-10 w-72 rounded-xl" />
      {/* Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, ci) => (
          <div key={ci} className="space-y-3">
            <Skeleton className="h-11 w-full rounded-xl" />
            {Array.from({ length: 2 }).map((_, ri) => (
              <div key={ri} className="rounded-2xl border-2 border-border bg-card overflow-hidden">
                <Skeleton className="h-14 rounded-none" />
                <div className="p-4 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
                <div className="px-4 pb-4">
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── History Tab ─────────────────────────────────────────────────────────────

function HistoryList({ orders, emptyText }: { orders: any[]; emptyText: string }) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground/50 border-2 border-dashed border-border rounded-2xl">
        <History className="w-8 h-8" />
        <p className="text-sm font-medium">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
      {orders.map((order: any) => {
        const title = getCardTitle(order);
        const typeLabel = getOrderTypeLabel(order);
        const itemCount = order.items?.length || 0;
        const isCancelled = order.status === 'cancelled';

        return (
          <div key={order.id} className="flex items-center gap-4 px-4 py-3">
            <div className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
              isCancelled ? 'bg-red-50' : 'bg-primary-50',
            )}>
              {isCancelled
                ? <XCircle className="w-4 h-4 text-red-500" />
                : <CheckCircle2 className="w-4 h-4 text-primary" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{title}</p>
              <p className="text-xs text-muted-foreground">
                {typeLabel} · {itemCount} {itemCount === 1 ? 'item' : 'itens'}
              </p>
            </div>
            <span className={cn(
              'text-xs font-semibold px-2 py-0.5 rounded-full shrink-0',
              isCancelled ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary-700',
            )}>
              {isCancelled ? 'Cancelado' : 'Entregue'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main KDS ────────────────────────────────────────────────────────────────

export default function KDS() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'live' | 'finished' | 'cancelled'>('live');
  const [checkedItems, setCheckedItems] = useState<Record<string, Set<number>>>({});
  const [deliveryModal, setDeliveryModal] = useState<string | null>(null);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState('');

  useLiveTimer();

  const notify = useNotify();
  const { data: orders = [], isLoading, refetch } = useGetOrdersQuery();
  const { data: deliveryPersons = [] } = useGetDeliveryPersonsQuery();
  const [updateStatus] = useUpdateOrderStatusMutation();
  const [assignDeliveryPerson] = useAssignDeliveryPersonMutation();

  const handleRefetch = useCallback(() => { refetch(); }, [refetch]);
  useSocket({ handlers: { 'order:created': handleRefetch, 'order:updated': handleRefetch } });

  // Active orders split into columns
  const activeOrders = useMemo(() =>
    orders
      .filter((o: any) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status))
      .sort((a: any, b: any) => parseUTC(a.createdAt).getTime() - parseUTC(b.createdAt).getTime()),
  [orders]);

  const columnOrders = useMemo(() =>
    COLUMNS.map((col) => ({
      col,
      orders: activeOrders.filter((o: any) => col.statuses.includes(o.status)),
    })),
  [activeOrders]);

  const finishedOrders = useMemo(() =>
    orders
      .filter((o: any) => ['delivered', 'picked_up', 'served', 'out_for_delivery'].includes(o.status))
      .sort((a: any, b: any) => parseUTC(b.createdAt).getTime() - parseUTC(a.createdAt).getTime())
      .slice(0, 20),
  [orders]);

  const cancelledOrders = useMemo(() =>
    orders
      .filter((o: any) => o.status === 'cancelled')
      .sort((a: any, b: any) => parseUTC(b.createdAt).getTime() - parseUTC(a.createdAt).getTime())
      .slice(0, 20),
  [orders]);

  const handleStart = async (orderId: string) => {
    setUpdatingOrderId(orderId);
    try {
      const order = orders.find((o: any) => o.id === orderId);
      if (order?.status === 'pending') {
        await updateStatus({ id: orderId, status: 'confirmed' }).unwrap();
        if (order) printOrderReceipt(order);
      }
      await updateStatus({ id: orderId, status: 'preparing' }).unwrap();
    } catch (err: any) { notify.error(err?.data?.message || 'Erro ao iniciar preparo.'); }
    setUpdatingOrderId(null);
  };

  const handleFinish = async (orderId: string) => {
    setUpdatingOrderId(orderId);
    try {
      await updateStatus({ id: orderId, status: 'ready' }).unwrap();
      setCheckedItems((prev) => { const next = { ...prev }; delete next[orderId]; return next; });
    } catch (err: any) { notify.error(err?.data?.message || 'Erro ao finalizar pedido.'); }
    setUpdatingOrderId(null);
  };

  const toggleItem = (orderId: string, itemIndex: number) => {
    setCheckedItems((prev) => {
      const current = prev[orderId] || new Set<number>();
      const next = new Set(current);
      if (next.has(itemIndex)) next.delete(itemIndex);
      else next.add(itemIndex);
      return { ...prev, [orderId]: next };
    });
  };

  const handleConfirmDelivery = async () => {
    if (!deliveryModal || !selectedDeliveryPerson) return;
    setUpdatingOrderId(deliveryModal);
    try {
      await assignDeliveryPerson({ orderId: deliveryModal, deliveryPersonId: selectedDeliveryPerson }).unwrap();
      await updateStatus({ id: deliveryModal, status: 'out_for_delivery' }).unwrap();
    } catch (err: any) { notify.error(err?.data?.message || 'Erro ao atribuir entregador.'); }
    setUpdatingOrderId(null); setDeliveryModal(null); setSelectedDeliveryPerson('');
  };

  const activeDeliveryPersons = deliveryPersons.filter((p: any) => p.isActive);

  if (isLoading) return <KDSSkeleton />;

  return (
    <div className="min-h-[calc(100vh-120px)] space-y-4">
      {/* ── Page header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ChefHat className="w-5 h-5 text-foreground" />
          <h1 className="text-lg font-bold tracking-tight text-foreground">Cozinha</h1>
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Desativar alerta sonoro' : 'Ativar alerta sonoro'}
          className={cn(
            'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-colors duration-150',
            soundEnabled
              ? 'bg-primary-50 border-primary-200 text-primary hover:bg-primary-100'
              : 'bg-muted border-border text-muted-foreground hover:text-foreground hover:bg-accent',
          )}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span className="hidden sm:inline">Alerta de pedidos</span>
        </button>
      </div>

      {/* ── TMA ── */}
      {activeOrders.length > 0 && (
        <TMABar orders={orders} />
      )}

      {/* ── View tabs ── */}
      <div className="flex items-center gap-1 border-b border-border">
        {([
          { id: 'live', label: 'Tempo real', count: activeOrders.length },
          { id: 'finished', label: 'Finalizados', count: finishedOrders.length },
          { id: 'cancelled', label: 'Cancelados', count: cancelledOrders.length },
        ] as const).map(({ id, label, count }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors duration-150',
              activeTab === id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
            {count > 0 && (
              <span className={cn(
                'text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums leading-none',
                activeTab === id ? 'bg-primary-100 text-primary' : 'bg-muted text-muted-foreground',
              )}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Live view: Kanban columns ── */}
      {activeTab === 'live' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {columnOrders.map(({ col, orders: colOrders }) => (
            <KDSColumn
              key={col.id}
              col={col}
              orders={colOrders}
              isUpdating={updatingOrderId}
              checkedItems={checkedItems}
              onToggleItem={toggleItem}
              onStart={handleStart}
              onFinish={handleFinish}
            />
          ))}
        </div>
      )}

      {/* ── Finished history ── */}
      {activeTab === 'finished' && (
        <HistoryList orders={finishedOrders} emptyText="Nenhum pedido finalizado ainda" />
      )}

      {/* ── Cancelled history ── */}
      {activeTab === 'cancelled' && (
        <HistoryList orders={cancelledOrders} emptyText="Nenhum pedido cancelado" />
      )}

      {/* ── Delivery Person Modal ── */}
      {deliveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Selecionar entregador">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setDeliveryModal(null)}
          />
          <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md mx-4 border border-border animate-scale-in motion-reduce:animate-none">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
                  <Truck className="w-4 h-4 text-primary" />
                </div>
                <h3 className="text-base font-semibold text-foreground">Selecionar Entregador</h3>
              </div>
              <button
                onClick={() => setDeliveryModal(null)}
                aria-label="Fechar"
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-6 space-y-4">
              {activeDeliveryPersons.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Nenhum entregador ativo.</p>
              ) : (
                <div className="space-y-2">
                  {activeDeliveryPersons.map((p: any) => (
                    <label
                      key={p.id}
                      className={cn(
                        'flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all duration-150',
                        selectedDeliveryPerson === p.id
                          ? 'border-primary bg-primary-50'
                          : 'border-border hover:border-primary/30 hover:bg-muted/50',
                      )}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value={p.id}
                        checked={selectedDeliveryPerson === p.id}
                        onChange={() => setSelectedDeliveryPerson(p.id)}
                        className="sr-only"
                      />
                      <div className={cn(
                        'w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors',
                        selectedDeliveryPerson === p.id ? 'border-primary bg-primary' : 'border-gray-300',
                      )}>
                        {selectedDeliveryPerson === p.id && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <span className="text-sm font-medium text-foreground">{p.name}</span>
                    </label>
                  ))}
                </div>
              )}

              <button
                onClick={handleConfirmDelivery}
                disabled={!selectedDeliveryPerson || updatingOrderId === deliveryModal}
                className={cn(
                  'w-full h-11 rounded-xl font-semibold text-sm',
                  'bg-primary text-white hover:bg-primary-dark active:bg-primary-dark',
                  'transition-colors duration-150',
                  'disabled:opacity-50 disabled:pointer-events-none',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                )}
              >
                {updatingOrderId === deliveryModal ? 'Confirmando…' : 'Confirmar Entregador'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
