import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Clock,
  Check,
  ChefHat,
  Truck,
  Package,
  XCircle,
  ShoppingCart,
  MapPin,
  CreditCard,
  FileText,
  Phone,
  User,
  X,
  Printer,
  UtensilsCrossed,
  CheckCircle2,
} from 'lucide-react';
import {
  useGetOrderQuery,
  useUpdateOrderStatusMutation,
  useGetDeliveryPersonsQuery,
  useAssignDeliveryPersonMutation,
} from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DetailPageSkeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/utils/formatPrice';
import { printOrderReceipt } from '@/utils/printOrderReceipt';
import { formatPhone } from '@/utils/formatPhone';
import { useNotify } from '@/hooks/useNotify';
import { cn } from '@/utils/cn';
import { Link } from 'react-router-dom';

// ─── Status configuration ─────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  string,
  { label: string; icon: React.ReactNode; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  pending: {
    label: 'Pendente',
    icon: <Clock className="w-3 h-3" />,
    variant: 'warning',
  },
  confirmed: {
    label: 'Confirmado',
    icon: <Check className="w-3 h-3" />,
    variant: 'info',
  },
  preparing: {
    label: 'Preparando',
    icon: <ChefHat className="w-3 h-3" />,
    variant: 'info',
  },
  ready: {
    label: 'Pronto',
    icon: <Package className="w-3 h-3" />,
    variant: 'success',
  },
  out_for_delivery: {
    label: 'Em Entrega',
    icon: <Truck className="w-3 h-3" />,
    variant: 'default',
  },
  delivered: {
    label: 'Entregue',
    icon: <Check className="w-3 h-3" />,
    variant: 'success',
  },
  picked_up: {
    label: 'Retirado',
    icon: <Check className="w-3 h-3" />,
    variant: 'success',
  },
  served: {
    label: 'Servido',
    icon: <Check className="w-3 h-3" />,
    variant: 'success',
  },
  cancelled: {
    label: 'Cancelado',
    icon: <XCircle className="w-3 h-3" />,
    variant: 'danger',
  },
};

const STATUS_FLOW: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

const STATUS_FLOW_PICKUP: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'picked_up',
};

const STATUS_FLOW_DINE_IN: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'served',
};

const ORDER_TYPE_LABELS: Record<string, string> = {
  delivery: 'Entrega',
  pickup: 'Retirada',
  dine_in: 'Consumo no Local',
};

const PAYMENT_LABELS: Record<string, string> = {
  pix: 'PIX',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  cash: 'Dinheiro',
};

const PAYMENT_STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
  pending: { label: 'Pendente', variant: 'warning' },
  paid: { label: 'Pago', variant: 'success' },
  failed: { label: 'Falhou', variant: 'danger' },
  refunded: { label: 'Reembolsado', variant: 'default' },
};

// ─── Stepper step definition ──────────────────────────────────────────────────

interface StepDef {
  status: string;
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
  timestampKey: string;
}

const DELIVERY_STEPS: StepDef[] = [
  { status: 'pending',          label: 'Pedido recebido',   description: 'Aguardando confirmação do restaurante',  Icon: Clock,         timestampKey: 'createdAt' },
  { status: 'confirmed',        label: 'Confirmado',        description: 'O restaurante aceitou o pedido',         Icon: Check,         timestampKey: 'confirmedAt' },
  { status: 'preparing',        label: 'Em preparo',        description: 'O pedido está sendo preparado',          Icon: ChefHat,       timestampKey: 'preparingAt' },
  { status: 'ready',            label: 'Pronto',            description: 'Aguardando entregador',                  Icon: Package,       timestampKey: 'readyAt' },
  { status: 'out_for_delivery', label: 'Saiu para entrega', description: 'O entregador está a caminho',            Icon: Truck,         timestampKey: 'outForDeliveryAt' },
  { status: 'delivered',        label: 'Entregue',          description: 'Pedido entregue com sucesso',            Icon: CheckCircle2,  timestampKey: 'deliveredAt' },
];

const PICKUP_STEPS: StepDef[] = [
  { status: 'pending',   label: 'Pedido recebido', description: 'Aguardando confirmação do restaurante', Icon: Clock,        timestampKey: 'createdAt' },
  { status: 'confirmed', label: 'Confirmado',      description: 'O restaurante aceitou o pedido',       Icon: Check,        timestampKey: 'confirmedAt' },
  { status: 'preparing', label: 'Em preparo',      description: 'O pedido está sendo preparado',        Icon: ChefHat,      timestampKey: 'preparingAt' },
  { status: 'ready',     label: 'Pronto',          description: 'Aguardando retirada',                  Icon: Package,      timestampKey: 'readyAt' },
  { status: 'picked_up', label: 'Retirado',        description: 'Pedido retirado com sucesso',          Icon: CheckCircle2, timestampKey: 'deliveredAt' },
];

const DINE_IN_STEPS: StepDef[] = [
  { status: 'pending',   label: 'Pedido recebido', description: 'Aguardando confirmação do restaurante', Icon: Clock,        timestampKey: 'createdAt' },
  { status: 'confirmed', label: 'Confirmado',      description: 'O restaurante aceitou o pedido',       Icon: Check,        timestampKey: 'confirmedAt' },
  { status: 'preparing', label: 'Em preparo',      description: 'O pedido está sendo preparado',        Icon: ChefHat,      timestampKey: 'preparingAt' },
  { status: 'ready',     label: 'Pronto',          description: 'Pronto para servir',                   Icon: Package,      timestampKey: 'readyAt' },
  { status: 'served',    label: 'Servido',         description: 'Pedido servido com sucesso',           Icon: CheckCircle2, timestampKey: 'deliveredAt' },
];

function getStepIndex(steps: StepDef[], status: string) {
  return steps.findIndex((s) => s.status === status);
}

// ─── Status Stepper ───────────────────────────────────────────────────────────

function StatusStepper({ order, isDeliveryOrder }: { order: any; isDeliveryOrder: boolean }) {
  const steps = isDeliveryOrder
    ? DELIVERY_STEPS
    : order.orderType === 'dine_in'
      ? DINE_IN_STEPS
      : PICKUP_STEPS;
  const isCancelled = order.status === 'cancelled';
  const currentIndex = isCancelled ? -1 : getStepIndex(steps, order.status);

  if (isCancelled) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/5 border border-destructive/20">
        <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
          <XCircle className="w-5 h-5 text-destructive" />
        </div>
        <div>
          <p className="text-sm font-semibold text-destructive">Pedido cancelado</p>
          {order.cancelledAt && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {new Date(order.cancelledAt).toLocaleString('pt-BR')}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      {steps.map((step, index) => {
        const StepIcon = step.Icon;
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isPending = index > currentIndex;
        const isLast = index === steps.length - 1;
        const timestamp = order[step.timestampKey];

        return (
          <div key={step.status} className="flex gap-4">
            {/* Icon + connector line */}
            <div className="flex flex-col items-center" aria-hidden="true">
              <div
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-300',
                  isCompleted && 'bg-primary text-white',
                  isCurrent && 'bg-primary text-white ring-4 ring-primary/20',
                  isPending && 'bg-muted text-muted-foreground/40',
                )}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <StepIcon className={cn('w-4 h-4', isCurrent && 'text-white')} />
                )}
              </div>
              {!isLast && (
                <div
                  className={cn(
                    'w-0.5 flex-1 my-1 rounded-full min-h-[24px] transition-colors duration-500',
                    index < currentIndex ? 'bg-primary' : 'bg-border',
                  )}
                />
              )}
            </div>

            {/* Text */}
            <div className={cn('flex-1 min-w-0', !isLast && 'pb-4')}>
              <div className="flex items-center gap-2 flex-wrap">
                <p
                  className={cn(
                    'text-sm font-semibold leading-tight',
                    isCurrent && 'text-primary',
                    isCompleted && 'text-foreground',
                    isPending && 'text-muted-foreground/40',
                  )}
                >
                  {step.label}
                </p>
                {isCurrent && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white leading-none">
                    agora
                  </span>
                )}
              </div>
              <p
                className={cn(
                  'text-xs mt-0.5',
                  (isCurrent || isCompleted) ? 'text-muted-foreground' : 'text-muted-foreground/30',
                )}
              >
                {timestamp
                  ? new Date(timestamp).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : step.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Info row helper ──────────────────────────────────────────────────────────

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="text-sm font-medium text-foreground">{children}</div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading } = useGetOrderQuery(id!);
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();
  const { data: deliveryPersons = [] } = useGetDeliveryPersonsQuery();
  const [assignDeliveryPerson] = useAssignDeliveryPersonMutation();

  const notify = useNotify();
  const [deliveryModal, setDeliveryModal] = useState(false);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState('');

  if (isLoading || !order) return <DetailPageSkeleton />;

  const isDeliveryOrder = !order?.orderType || order?.orderType === 'delivery';
  const statusFlow = isDeliveryOrder
    ? STATUS_FLOW
    : order?.orderType === 'dine_in'
      ? STATUS_FLOW_DINE_IN
      : STATUS_FLOW_PICKUP;
  const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const nextStatus = statusFlow[order.status];
  const activeDeliveryPersons = deliveryPersons.filter((p: any) => p.isActive);

  // ─── Handlers ────────────────────────────────────────────────────────────

  const handleAdvanceStatus = async () => {
    if (!order) return;
    const next = statusFlow[order.status];
    if (!next) return;

    if (next === 'out_for_delivery') {
      setSelectedDeliveryPerson(order.deliveryPersonId || '');
      setDeliveryModal(true);
      return;
    }

    await updateStatus({ id: order.id, status: next }).unwrap();
    notify.success(`Status atualizado para ${STATUS_CONFIG[next]?.label || next}`);

    if (order.status === 'pending' && next === 'confirmed') {
      printOrderReceipt(order);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!order || !selectedDeliveryPerson) return;
    await updateStatus({
      id: order.id,
      status: 'out_for_delivery',
      deliveryPersonId: selectedDeliveryPerson,
    }).unwrap();
    notify.success('Pedido enviado para entrega');
    setDeliveryModal(false);
    setSelectedDeliveryPerson('');
  };

  const handleCancel = async () => {
    if (!order) return;
    await updateStatus({ id: order.id, status: 'cancelled' }).unwrap();
    notify.success('Pedido cancelado');
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`Pedido #${order.orderNumber || order.id?.slice(0, 8)}`}
        backTo="/admin/orders"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => printOrderReceipt(order)}>
              <Printer className="w-4 h-4" />
              Imprimir
            </Button>
            {nextStatus && order.status !== 'cancelled' && (
              <Button onClick={handleAdvanceStatus} disabled={isUpdating} loading={isUpdating}>
                {STATUS_CONFIG[nextStatus]?.icon}
                Marcar como {STATUS_CONFIG[nextStatus]?.label}
              </Button>
            )}
            {!['cancelled', 'delivered', 'picked_up', 'served'].includes(order.status) && (
              <Button variant="danger" onClick={handleCancel} disabled={isUpdating}>
                <XCircle className="w-4 h-4" />
                Cancelar
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* ── Left column ─────────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Status + metadata strip */}
          <Card className="overflow-hidden">
            {/* Top color strip */}
            <div
              className={cn(
                'px-6 py-4 flex items-center justify-between gap-4',
                order.status === 'cancelled'
                  ? 'bg-destructive/5 border-b border-destructive/10'
                  : order.status === 'delivered'
                  ? 'bg-primary/5 border-b border-primary/10'
                  : 'bg-primary/5 border-b border-primary/10',
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                    order.status === 'cancelled'
                      ? 'bg-destructive/10 text-destructive'
                      : 'bg-primary/10 text-primary',
                  )}
                >
                  {order.status === 'cancelled' ? (
                    <XCircle className="w-5 h-5" />
                  ) : ['delivered', 'picked_up', 'served'].includes(order.status) ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <ShoppingCart className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Status atual</p>
                  <Badge variant={config.variant} className="mt-0.5">
                    {config.icon}
                    {config.label}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-6 text-right">
                {order.orderType && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Tipo</p>
                    <p className="text-sm font-semibold text-foreground">
                      {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Data</p>
                  <p className="text-sm font-semibold text-foreground tabular-nums">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Status stepper */}
            <div className="px-6 py-5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                Histórico do pedido
              </p>
              <StatusStepper order={order} isDeliveryOrder={isDeliveryOrder} />
            </div>
          </Card>

          {/* Items + totals */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-5">
              <ShoppingCart className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-base font-semibold text-foreground">Itens do Pedido</h2>
              <span className="ml-auto text-xs text-muted-foreground">
                {order.items?.length ?? 0} {order.items?.length === 1 ? 'item' : 'itens'}
              </span>
            </div>

            <div className="divide-y divide-border/60">
              {order.items?.map((item: any, idx: number) => (
                <div key={idx} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground leading-snug">
                      <span className="text-muted-foreground mr-1">{item.quantity}×</span>
                      {item.productName || item.product?.name || item.name}
                    </p>
                    {(item.variationName || item.variation?.name) && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Variação: {item.variationName || item.variation?.name}
                      </p>
                    )}
                    {item.extras && item.extras.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Extras:{' '}
                        {item.extras
                          .map(
                            (e: any) =>
                              `${e.extraName || e.name} (+${formatPrice(Number(e.extraPrice || e.price || 0))})`,
                          )
                          .join(', ')}
                      </p>
                    )}
                    {item.notes && (
                      <p className="text-xs text-muted-foreground/70 mt-0.5 italic">
                        Obs: {item.notes}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-foreground tabular-nums shrink-0">
                    {formatPrice(
                      (() => {
                        const unitPrice = Number(item.unitPrice || item.price || 0);
                        const extrasTotal = (item.extras || []).reduce(
                          (s: number, e: any) => s + Number(e.extraPrice || e.price || 0),
                          0,
                        );
                        return (unitPrice + extrasTotal) * (item.quantity || 1);
                      })(),
                    )}
                  </p>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums text-foreground">{formatPrice(Number(order.subtotal) || 0)}</span>
              </div>
              {Number(order.deliveryFee) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Taxa de Entrega</span>
                  <span className="tabular-nums text-foreground">{formatPrice(Number(order.deliveryFee))}</span>
                </div>
              )}
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Desconto</span>
                  <span className="tabular-nums text-emerald-600">−{formatPrice(Number(order.discount))}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-foreground pt-3 border-t border-border">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(Number(order.total) || 0)}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* ── Right column ────────────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Customer */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">Cliente</h2>
            </div>
            <div className="space-y-3">
              <InfoRow label="Nome">
                {order.customer?.name || 'Não informado'}
              </InfoRow>
              {order.customer?.phone && (
                <InfoRow label="Telefone">
                  <a
                    href={`tel:${order.customer.phone}`}
                    className="text-primary flex items-center gap-1.5 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {formatPhone(order.customer.phone)}
                  </a>
                </InfoRow>
              )}
              {order.customer?.email && (
                <InfoRow label="Email">
                  <span className="text-sm text-foreground break-all">{order.customer.email}</span>
                </InfoRow>
              )}
            </div>
          </Card>

          {/* Table (dine-in) */}
          {order.orderType === 'dine_in' && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <UtensilsCrossed className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Mesa</h2>
              </div>
              <div className="space-y-3">
                <InfoRow label="Número da Mesa">
                  Mesa {order.table?.number || '—'}
                  {order.table?.label && ` (${order.table.label})`}
                </InfoRow>
                {order.customerName && (
                  <InfoRow label="Nome na Comanda">{order.customerName}</InfoRow>
                )}
              </div>
            </Card>
          )}

          {/* Payment */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">Pagamento</h2>
            </div>
            <div className="space-y-3">
              {order.paymentMethod && (
                <InfoRow label="Método">
                  {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
                </InfoRow>
              )}
              {order.paymentStatus && (
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">Status</p>
                  <Badge variant={PAYMENT_STATUS_LABELS[order.paymentStatus]?.variant ?? 'default'}>
                    {PAYMENT_STATUS_LABELS[order.paymentStatus]?.label || order.paymentStatus}
                  </Badge>
                </div>
              )}
              {Number(order.changeFor) > 0 && (
                <div className="mt-2 p-3 bg-amber-50 border border-amber-100 rounded-xl space-y-1.5">
                  <p className="text-xs font-semibold text-amber-700">Troco</p>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Paga com</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatPrice(Number(order.changeFor))}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Total</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatPrice(Number(order.total))}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm pt-1.5 border-t border-amber-200">
                    <span className="font-bold text-amber-700">Troco</span>
                    <span className="font-bold text-amber-700 tabular-nums">
                      {formatPrice(Number(order.changeFor) - Number(order.total))}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Address */}
          {(order.addressSnapshot || order.address) && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Endereço</h2>
              </div>
              {(() => {
                const addr = order.addressSnapshot || order.address;
                return (
                  <div className="space-y-0.5 text-sm text-foreground">
                    <p>{addr.street}{addr.number ? `, ${addr.number}` : ''}</p>
                    {addr.complement && <p className="text-muted-foreground">{addr.complement}</p>}
                    <p className="text-muted-foreground">
                      {addr.neighborhood}
                      {addr.city ? ` — ${addr.city}` : ''}
                    </p>
                    {(addr.zipCode || addr.zipcode) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        CEP: {addr.zipCode || addr.zipcode}
                      </p>
                    )}
                  </div>
                );
              })()}
            </Card>
          )}

          {/* Delivery person — only for delivery orders */}
          {isDeliveryOrder && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Truck className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Entregador</h2>
              </div>

              {activeDeliveryPersons.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum entregador cadastrado.</p>
              ) : (
                <>
                  <select
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    value={order.deliveryPersonId || ''}
                    onChange={async (e) => {
                      const value = e.target.value || null;
                      await assignDeliveryPerson({ orderId: order.id, deliveryPersonId: value });
                    }}
                  >
                    <option value="">Sem entregador</option>
                    {activeDeliveryPersons.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.vehicle ? ` (${p.vehicle})` : ''}
                      </option>
                    ))}
                  </select>
                  {order.deliveryPerson && (
                    <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <a href={`tel:${order.deliveryPerson.phone}`} className="text-primary hover:underline">
                        {formatPhone(order.deliveryPerson.phone)}
                      </a>
                      {order.deliveryPerson.vehicle && (
                        <span className="text-muted-foreground">| {order.deliveryPerson.vehicle}</span>
                      )}
                    </div>
                  )}
                </>
              )}
            </Card>
          )}

          {/* Notes */}
          {order.notes && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Observações</h2>
              </div>
              <p className="text-sm text-foreground bg-amber-50 border border-amber-100 rounded-xl p-3 leading-relaxed">
                {order.notes}
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* ── Modal: Select Delivery Person ─────────────────────────────────── */}
      {deliveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDeliveryModal(false)} />
          <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" />
                <h3 className="text-base font-semibold text-foreground">Selecionar Entregador</h3>
              </div>
              <button
                onClick={() => setDeliveryModal(false)}
                className="p-1.5 hover:bg-muted/50 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-muted-foreground mb-4">
                Selecione o entregador antes de enviar o pedido para entrega.
              </p>

              {activeDeliveryPersons.length === 0 ? (
                <div className="text-center py-6">
                  <Truck className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Nenhum entregador ativo cadastrado.</p>
                  <Link
                    to="/admin/delivery-persons"
                    className="text-sm text-primary hover:underline mt-1 inline-block"
                  >
                    Cadastrar entregador
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {activeDeliveryPersons.map((person: any) => (
                    <label
                      key={person.id}
                      className={cn(
                        'flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
                        selectedDeliveryPerson === person.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/40',
                      )}
                    >
                      <input
                        type="radio"
                        name="deliveryPerson"
                        value={person.id}
                        checked={selectedDeliveryPerson === person.id}
                        onChange={() => setSelectedDeliveryPerson(person.id)}
                        className="sr-only"
                      />
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                          selectedDeliveryPerson === person.id
                            ? 'bg-primary text-white'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        <Truck className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{person.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatPhone(person.phone)}
                          {person.vehicle && ` · ${person.vehicle}`}
                        </p>
                      </div>
                      {selectedDeliveryPerson === person.id && (
                        <Check className="w-4 h-4 text-primary" />
                      )}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
              <Button variant="outline" onClick={() => setDeliveryModal(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleConfirmDelivery}
                disabled={!selectedDeliveryPerson || isUpdating}
                loading={isUpdating}
              >
                <Truck className="w-4 h-4" />
                Enviar para entrega
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
