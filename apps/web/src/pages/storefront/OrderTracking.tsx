import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  ChefHat,
  Package,
  Truck,
  Home,
  XCircle,
  RefreshCw,
  Star,
  MapPin,
} from 'lucide-react';
import { useState } from 'react';
import { useGetOrderTrackingQuery, useCancelOrderMutation } from '@/api/customerApi';
import { useAppSelector } from '@/store/hooks';
import { useOrderTracking } from '@/hooks/useOrderTracking';
import { formatPrice } from '@/utils/formatPrice';

type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

interface StatusStep {
  status: OrderStatus;
  label: string;
  description: string;
  icon: typeof Clock;
}

const STATUS_STEPS: StatusStep[] = [
  {
    status: 'pending',
    label: 'Pedido recebido',
    description: 'Aguardando confirmacao do restaurante',
    icon: Clock,
  },
  {
    status: 'confirmed',
    label: 'Confirmado',
    description: 'O restaurante aceitou seu pedido',
    icon: CheckCircle2,
  },
  {
    status: 'preparing',
    label: 'Em preparo',
    description: 'Seu pedido esta sendo preparado',
    icon: ChefHat,
  },
  {
    status: 'ready',
    label: 'Pronto',
    description: 'Pedido pronto, aguardando entregador',
    icon: Package,
  },
  {
    status: 'out_for_delivery',
    label: 'Saiu para entrega',
    description: 'O entregador esta a caminho',
    icon: Truck,
  },
  {
    status: 'delivered',
    label: 'Entregue',
    description: 'Pedido entregue com sucesso!',
    icon: Home,
  },
];

function getStepIndex(status: OrderStatus): number {
  if (status === 'cancelled') return -1;
  return STATUS_STEPS.findIndex((s) => s.status === status);
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function OrderTrackingSkeleton() {
  return (
    <div className="pb-6">
      {/* Header skeleton */}
      <div className="bg-white px-4 py-4 border-b border-gray-100 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg skeleton-shimmer shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-40 rounded-full skeleton-shimmer" />
          <div className="h-3 w-28 rounded-full skeleton-shimmer" />
        </div>
        <div className="w-8 h-8 rounded-lg skeleton-shimmer shrink-0" />
      </div>

      {/* Status banner skeleton */}
      <div className="h-24 skeleton-shimmer mx-0" style={{ borderRadius: 0 }} />

      {/* Stepper card skeleton */}
      <div className="px-4 pt-5">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-5">
          <div className="h-4 w-36 rounded-full skeleton-shimmer" />
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex gap-4 items-center">
              <div className="w-10 h-10 rounded-full skeleton-shimmer shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-32 rounded-full skeleton-shimmer" />
                <div className="h-3 w-48 rounded-full skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Items card skeleton */}
      <div className="px-4 pt-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="h-4 w-36 rounded-full skeleton-shimmer" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-3.5 w-40 rounded-full skeleton-shimmer" />
              <div className="h-3.5 w-16 rounded-full skeleton-shimmer" />
            </div>
          ))}
          <div className="border-t border-gray-100 pt-3 flex justify-between">
            <div className="h-4 w-12 rounded-full skeleton-shimmer" />
            <div className="h-4 w-20 rounded-full skeleton-shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function OrderTracking() {
  const { slug, orderId } = useParams<{ slug: string; orderId: string }>();
  const navigate = useNavigate();

  const isAuthenticated = useAppSelector((s) => s.customerAuth.isAuthenticated);
  const [cancelOrder, { isLoading: cancelling }] = useCancelOrderMutation();
  const [cancelError, setCancelError] = useState('');

  const { data: apiOrder, isLoading, error, refetch } = useGetOrderTrackingQuery(
    { slug: slug!, orderId: orderId! },
    {
      skip: !slug || !orderId,
      pollingInterval: 30000,
    },
  );

  // Real-time updates via WebSocket
  const { orderUpdate } = useOrderTracking(orderId || null, slug || null);

  // Use WebSocket data if available, otherwise fall back to API data
  const order = orderUpdate || apiOrder;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ── Loading ────────────────────────────────────────────────────────────────

  if (isLoading) {
    return <OrderTrackingSkeleton />;
  }

  // ── Error / not found ──────────────────────────────────────────────────────

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-5">
          <XCircle className="w-8 h-8 text-gray-300" />
        </div>
        <p className="text-base font-semibold text-gray-700 mb-1">
          {(error as any)?.data?.message || 'Pedido nao encontrado'}
        </p>
        <p className="text-sm text-gray-400 mb-6 max-w-xs">
          Verifique o link ou volte ao inicio para acompanhar seus pedidos.
        </p>
        <button
          onClick={() => navigate(`/${slug}`)}
          className="btn-primary px-8"
        >
          Voltar ao inicio
        </button>
      </div>
    );
  }

  // ── Derived state ──────────────────────────────────────────────────────────

  const currentStepIndex = getStepIndex(order.status);
  const isCancelled = order.status === 'cancelled';
  const isDelivered =
    order.status === 'delivered' ||
    order.status === 'picked_up' ||
    order.status === 'served';

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="pb-10">

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div className="bg-white px-4 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/${slug}`)}
            className="p-2 -ml-2 rounded-xl hover:bg-gray-50 active:bg-gray-100 transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <div>
            <h1 className="text-[17px] font-bold text-gray-900 tracking-tight">
              Pedido #{order.id.slice(-6).toUpperCase()}
            </h1>
            <p className="text-[11px] text-gray-400 mt-px">
              {formatDate(order.created_at)}
            </p>
          </div>
        </div>
        <button
          onClick={() => refetch()}
          className="p-2 rounded-xl hover:bg-gray-50 active:bg-gray-100 transition-colors"
          aria-label="Atualizar"
        >
          <RefreshCw className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* ── Status hero ──────────────────────────────────────────────────── */}
      <StatusHero
        isCancelled={isCancelled}
        isDelivered={isDelivered}
        currentStepIndex={currentStepIndex}
      />

      {/* ── Cancel action (pending only) ──────────────────────────────── */}
      {order.status === 'pending' && (
        <div className="px-4 pt-4">
          <div className="bg-red-50 rounded-2xl border border-red-100 p-4">
            <p className="text-xs text-red-600 font-medium mb-3">
              Voce ainda pode cancelar enquanto o restaurante nao confirmou.
            </p>
            {cancelError && (
              <p className="text-xs text-red-600 mb-2">{cancelError}</p>
            )}
            <button
              onClick={async () => {
                setCancelError('');
                try {
                  await cancelOrder({ slug: slug!, orderId: orderId! }).unwrap();
                  refetch();
                } catch (err: any) {
                  setCancelError(err?.data?.message || 'Nao foi possivel cancelar o pedido.');
                }
              }}
              disabled={cancelling}
              className="w-full py-2.5 rounded-xl border border-red-200 bg-white text-red-600 font-semibold text-sm hover:bg-red-50 active:scale-[0.98] transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelling ? 'Cancelando...' : 'Cancelar pedido'}
            </button>
          </div>
        </div>
      )}

      {/* ── Cancelled terminal state ──────────────────────────────────── */}
      {isCancelled && (
        <div className="px-4 pt-4">
          <div className="bg-gray-50 rounded-2xl border border-gray-200 p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center mx-auto mb-3">
              <XCircle className="w-6 h-6 text-gray-500" />
            </div>
            <p className="text-sm font-semibold text-gray-700">Pedido cancelado</p>
            <p className="text-xs text-gray-400 mt-1">
              Esperamos te ver em breve por aqui novamente.
            </p>
          </div>
        </div>
      )}

      {/* ── Status stepper ───────────────────────────────────────────── */}
      {!isCancelled && (
        <section className="px-4 pt-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="text-[15px] font-bold text-gray-900 mb-5">
              Acompanhe seu pedido
            </h2>
            <div>
              {STATUS_STEPS.map((step, index) => {
                const StepIcon = step.icon;
                const isCompleted = index <= currentStepIndex;
                const isCurrent = index === currentStepIndex;
                const isLast = index === STATUS_STEPS.length - 1;

                return (
                  <div key={step.status} className="flex gap-4">
                    {/* Dot + connector */}
                    <div className="flex flex-col items-center" aria-hidden="true">
                      <div
                        className={[
                          'w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-300',
                          isCompleted
                            ? 'text-white shadow-sm'
                            : 'bg-gray-100 text-gray-300',
                          isCurrent
                            ? 'ring-4 ring-offset-2'
                            : '',
                        ].join(' ')}
                        style={
                          isCompleted
                            ? { backgroundColor: 'var(--tenant-primary)' }
                            : isCurrent
                            ? { '--tw-ring-color': 'color-mix(in srgb, var(--tenant-primary) 25%, transparent)' } as React.CSSProperties
                            : {}
                        }
                      >
                        {isCompleted && !isCurrent ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : isCurrent ? (
                          <StepIcon className="w-5 h-5" />
                        ) : (
                          <StepIcon className="w-4 h-4" />
                        )}
                      </div>
                      {!isLast && (
                        <div
                          className={[
                            'w-0.5 flex-1 my-1 rounded-full min-h-[28px] transition-colors duration-500',
                            index < currentStepIndex
                              ? ''
                              : 'bg-gray-100',
                          ].join(' ')}
                          style={
                            index < currentStepIndex
                              ? { backgroundColor: 'var(--tenant-primary)' }
                              : {}
                          }
                        />
                      )}
                    </div>

                    {/* Label */}
                    <div className={isLast ? 'pb-0' : 'pb-5'}>
                      <p
                        className={[
                          'text-sm font-semibold leading-tight',
                          isCurrent ? '' : isCompleted ? 'text-gray-700' : 'text-gray-300',
                        ].join(' ')}
                        style={isCurrent ? { color: 'var(--tenant-primary)' } : {}}
                      >
                        {step.label}
                        {isCurrent && (
                          <span
                            className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full text-white align-middle"
                            style={{ backgroundColor: 'var(--tenant-primary)' }}
                          >
                            agora
                          </span>
                        )}
                      </p>
                      <p
                        className={[
                          'text-xs mt-0.5',
                          isCompleted ? 'text-gray-400' : 'text-gray-200',
                        ].join(' ')}
                      >
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Delivered celebration ─────────────────────────────────────── */}
      {isDelivered && (
        <div className="px-4 pt-4">
          <div
            className="rounded-2xl p-5 text-white text-center"
            style={{ backgroundColor: 'var(--tenant-primary)' }}
          >
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <p className="font-bold text-[15px]">Bom apetite!</p>
            <p className="text-sm text-white/75 mt-1">
              Esperamos que aproveite cada garfada.
            </p>
          </div>
        </div>
      )}

      {/* ── Order items ──────────────────────────────────────────────── */}
      <section className="px-4 pt-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-[15px] font-bold text-gray-900 mb-4">Detalhes do pedido</h2>

          <div className="space-y-3 mb-4">
            {order.items?.map((item: any, index: number) => (
              <div key={index} className="flex items-start justify-between gap-3 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="text-gray-800 font-medium leading-snug">
                    <span
                      className="inline-block text-[11px] font-bold px-1.5 py-0.5 rounded-md text-white mr-1.5 align-middle"
                      style={{ backgroundColor: 'var(--tenant-primary)' }}
                    >
                      {item.quantity}x
                    </span>
                    {item.product_name}
                  </p>
                  {item.variation_name && (
                    <p className="text-xs text-gray-400 mt-0.5 ml-[calc(1.5em+0.375rem+0.25rem)]">
                      {item.variation_name}
                    </p>
                  )}
                  {item.extras && item.extras.length > 0 && (
                    <p className="text-xs text-gray-400 mt-0.5 ml-[calc(1.5em+0.375rem+0.25rem)]">
                      + {item.extras.map((e: any) => e.extra_name || e.name).join(', ')}
                    </p>
                  )}
                </div>
                <span className="text-gray-700 font-semibold whitespace-nowrap tabular-nums">
                  {formatPrice(
                    (item.unit_price +
                      (item.extras?.reduce(
                        (s: number, e: any) => s + (e.extra_price || e.price || 0),
                        0,
                      ) || 0)) *
                      item.quantity,
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-3 space-y-2">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Taxa de entrega</span>
              <span className="font-medium">
                {order.delivery_fee === 0
                  ? 'Gratis'
                  : formatPrice(order.delivery_fee)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-100">
              <span className="text-base font-bold text-gray-900">Total</span>
              <span
                className="text-lg font-extrabold tabular-nums"
                style={{ color: 'var(--tenant-primary)' }}
              >
                {formatPrice(order.total)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Delivery address ─────────────────────────────────────────── */}
      {order.address_snapshot && (
        <section className="px-4 pt-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--tenant-primary)' }} />
              <h2 className="text-[15px] font-bold text-gray-900">Endereço de entrega</h2>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">
              {order.address_snapshot.street}, {order.address_snapshot.number}
              {order.address_snapshot.complement && ` — ${order.address_snapshot.complement}`}
            </p>
            <p className="text-sm text-gray-600">
              {order.address_snapshot.neighborhood} — {order.address_snapshot.city}
              {order.address_snapshot.state && `/${order.address_snapshot.state}`}
            </p>
            {order.address_snapshot.zip_code && (
              <p className="text-xs text-gray-400 mt-1.5">
                CEP: {order.address_snapshot.zip_code}
              </p>
            )}
          </div>
        </section>
      )}

      {/* ── Review CTA ───────────────────────────────────────────────── */}
      {isDelivered && isAuthenticated && (
        <div className="px-4 pt-4">
          <Link
            to={`/${slug}/review/${orderId}`}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-white font-semibold transition-all duration-200 active:scale-[0.98]"
            style={{ backgroundColor: 'var(--tenant-primary)' }}
          >
            <Star className="w-4 h-4" />
            Avaliar Pedido
          </Link>
        </div>
      )}

      {/* ── Back to store ─────────────────────────────────────────────── */}
      <div className="px-4 pt-3 pb-4">
        <Link
          to={`/${slug}`}
          className="block w-full text-center py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 active:bg-gray-100 transition-colors"
        >
          Voltar ao inicio
        </Link>
      </div>
    </div>
  );
}

// ── Status hero ───────────────────────────────────────────────────────────────

function StatusHero({
  isCancelled,
  isDelivered,
  currentStepIndex,
}: {
  isCancelled: boolean;
  isDelivered: boolean;
  currentStepIndex: number;
}) {
  if (isCancelled) {
    return (
      <div className="bg-gray-800 px-5 py-5 text-white flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
          <XCircle className="w-6 h-6 text-gray-300" />
        </div>
        <div>
          <p className="font-bold text-[17px] leading-tight">Pedido cancelado</p>
          <p className="text-sm text-white/60 mt-0.5">Seu pedido foi cancelado</p>
        </div>
      </div>
    );
  }

  if (isDelivered) {
    return (
      <div
        className="px-5 py-5 text-white flex items-center gap-4"
        style={{ backgroundColor: 'var(--tenant-primary)' }}
      >
        <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <p className="font-bold text-[17px] leading-tight">Pedido entregue!</p>
          <p className="text-sm text-white/75 mt-0.5">
            Esperamos que aproveite sua refeicao!
          </p>
        </div>
      </div>
    );
  }

  const step = STATUS_STEPS[currentStepIndex];
  const StepIcon = step?.icon || Clock;

  return (
    <div
      className="px-5 py-5 text-white flex items-center gap-4"
      style={{ backgroundColor: 'var(--tenant-primary)' }}
    >
      {/* Animated pulse ring on current step icon */}
      <div className="relative shrink-0">
        <div
          className="absolute inset-0 rounded-full animate-ping opacity-30"
          style={{ backgroundColor: 'white' }}
          aria-hidden="true"
        />
        <div className="relative w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
          <StepIcon className="w-6 h-6 text-white" />
        </div>
      </div>
      <div>
        <p className="font-bold text-[17px] leading-tight">
          {step?.label || 'Processando'}
        </p>
        <p className="text-sm text-white/75 mt-0.5">{step?.description}</p>
      </div>

      {/* Reduced motion: suppress ping */}
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .animate-ping { animation: none; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
