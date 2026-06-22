import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Clock,
  Check,
  ChefHat,
  Truck,
  Package,
  XCircle,
  Timer,
  X,
  CheckSquare,
  Square,
  Minus,
} from 'lucide-react';
import {
  useGetOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetDeliveryPersonsQuery,
  useBulkOrderStatusMutation,
} from '@/api/adminApi';
import { useSocket } from '@/hooks/useSocket';
import { usePermission } from '@/hooks/usePermission';
import { SearchInput } from '@/components/ui/SearchInput';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatPrice } from '@/utils/formatPrice';
import { formatPhone } from '@/utils/formatPhone';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';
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

function getStatusFlow(orderType?: string) {
  if (!orderType || orderType === 'delivery') return STATUS_FLOW;
  return orderType === 'dine_in' ? STATUS_FLOW_DINE_IN : STATUS_FLOW_PICKUP;
}

const STATUS_TABS = [
  { key: 'all', label: 'Todos' },
  { key: 'pending', label: 'Pendentes' },
  { key: 'confirmed', label: 'Confirmados' },
  { key: 'preparing', label: 'Preparando' },
  { key: 'ready', label: 'Prontos' },
  { key: 'out_for_delivery', label: 'Em Entrega' },
  { key: 'delivered', label: 'Entregues' },
  { key: 'cancelled', label: 'Cancelados' },
];

const BULK_ELIGIBLE_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getElapsedTime(order: any): string | null {
  if (order.status === 'delivered' && order.deliveredAt && order.createdAt) {
    const diff = Math.round((new Date(order.deliveredAt).getTime() - new Date(order.createdAt).getTime()) / 60000);
    if (diff < 60) return `${diff}min`;
    return `${Math.floor(diff / 60)}h ${diff % 60}min`;
  }
  if (order.status === 'cancelled') return null;
  if (!order.createdAt) return null;
  const diff = Math.round((Date.now() - new Date(order.createdAt).getTime()) / 60000);
  if (diff < 1) return 'agora';
  if (diff < 60) return `${diff}min`;
  return `${Math.floor(diff / 60)}h ${diff % 60}min`;
}

function getTimeColor(order: any): string {
  if (order.status === 'delivered') return 'text-emerald-600';
  if (!order.createdAt) return 'text-muted-foreground';
  const diff = Math.round((Date.now() - new Date(order.createdAt).getTime()) / 60000);
  if (diff >= 30) return 'text-red-600';
  if (diff >= 15) return 'text-amber-600';
  return 'text-muted-foreground';
}

// ─── Status filter chips ──────────────────────────────────────────────────────

function StatusChips({
  activeTab,
  onChange,
  counts,
}: {
  activeTab: string;
  onChange: (key: string) => void;
  counts: Record<string, number>;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {STATUS_TABS.map((tab) => {
        const isActive = activeTab === tab.key;
        const count = counts[tab.key] ?? 0;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150',
              isActive
                ? 'bg-primary text-white shadow-sm'
                : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground',
            )}
          >
            {tab.label}
            {tab.key !== 'all' && count > 0 && (
              <span
                className={cn(
                  'inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full text-[10px] font-bold px-1',
                  isActive ? 'bg-white/20 text-white' : 'bg-border text-muted-foreground',
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Order row ────────────────────────────────────────────────────────────────

interface OrderRowProps {
  order: any;
  isSelected: boolean;
  isEligible: boolean;
  isUpdating: boolean;
  onToggleSelect: (id: string) => void;
  onAdvanceStatus: (orderId: string, status: string, orderType?: string) => void;
  onCancel: (orderId: string) => void;
}

function OrderRow({
  order,
  isSelected,
  isEligible,
  isUpdating,
  onToggleSelect,
  onAdvanceStatus,
  onCancel,
}: OrderRowProps) {
  const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const flow = getStatusFlow(order.orderType);
  const nextStatus = flow[order.status];
  const elapsed = getElapsedTime(order);
  const timeColor = getTimeColor(order);

  const customerLabel =
    order.customer?.name ||
    order.customerName ||
    (order.orderType === 'dine_in' && order.table ? `Mesa ${order.table.number}` : 'Cliente não informado');

  return (
    <tr
      className={cn(
        'group hover:bg-muted/40 transition-colors duration-100',
        isSelected && 'bg-primary/5',
      )}
    >
      {/* Checkbox */}
      <td className="px-3 py-3.5 w-10">
        {isEligible ? (
          <button
            type="button"
            onClick={() => onToggleSelect(order.id)}
            className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
          >
            {isSelected ? (
              <CheckSquare className="w-4 h-4 text-primary" />
            ) : (
              <Square className="w-4 h-4" />
            )}
          </button>
        ) : (
          <div className="w-6 h-6" />
        )}
      </td>

      {/* Order number */}
      <td className="px-4 py-3.5">
        <Link
          to={`/admin/orders/${order.id}`}
          className="font-semibold text-sm text-primary hover:underline tabular-nums"
        >
          #{order.orderNumber}
        </Link>
      </td>

      {/* Customer */}
      <td className="px-4 py-3.5 text-sm text-foreground">
        <span className="font-medium">{customerLabel}</span>
      </td>

      {/* Items count */}
      <td className="px-4 py-3.5 text-sm text-muted-foreground tabular-nums">
        {order.items?.length ?? 0} {order.items?.length === 1 ? 'item' : 'itens'}
      </td>

      {/* Total */}
      <td className="px-4 py-3.5 text-sm font-semibold text-foreground tabular-nums">
        {formatPrice(order.total || 0)}
      </td>

      {/* Status badge */}
      <td className="px-4 py-3.5">
        <Badge variant={config.variant}>
          {config.icon}
          {config.label}
        </Badge>
      </td>

      {/* Elapsed time */}
      <td className="px-4 py-3.5">
        {elapsed ? (
          <span className={cn('text-xs font-semibold flex items-center gap-1', timeColor)}>
            <Timer className="w-3 h-3 shrink-0" />
            {elapsed}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>

      {/* Date */}
      <td className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums">
        {order.createdAt
          ? new Date(order.createdAt).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '—'}
      </td>

      {/* Row actions */}
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
          {nextStatus && order.status !== 'cancelled' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAdvanceStatus(order.id, order.status, order.orderType)}
              disabled={isUpdating}
              className="text-xs"
            >
              {order.status === 'pending' ? (
                <>
                  <ShoppingCart className="w-3 h-3" />
                  Ver pedido
                </>
              ) : (
                <>
                  {STATUS_CONFIG[nextStatus]?.icon}
                  {STATUS_CONFIG[nextStatus]?.label}
                </>
              )}
            </Button>
          )}
          {!['cancelled', 'delivered', 'picked_up', 'served'].includes(order.status) && (
            <button
              onClick={() => onCancel(order.id)}
              disabled={isUpdating}
              className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50"
              title="Cancelar pedido"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function OrderList() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [, setTick] = useState(0);
  const [deliveryModal, setDeliveryModal] = useState<{ orderId: string; currentStatus: string } | null>(null);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCancelConfirm, setBulkCancelConfirm] = useState(false);
  const notify = useNotify();

  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const { data: orders = [], isLoading, refetch } = useGetOrdersQuery();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();
  const { data: deliveryPersons = [] } = useGetDeliveryPersonsQuery();
  const [bulkOrderStatus, { isLoading: isBulkLoading }] = useBulkOrderStatusMutation();

  // Live timer tick every 30s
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

  const filtered = useMemo(() => {
    let result = orders;
    if (statusFilter !== 'all') {
      result = result.filter((o: any) => o.status === statusFilter);
    }
    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(
        (o: any) =>
          o.customer?.name?.toLowerCase().includes(term) ||
          String(o.orderNumber)?.includes(term),
      );
    }
    return result;
  }, [orders, statusFilter, search]);

  const eligibleFiltered = useMemo(
    () => filtered.filter((o: any) => BULK_ELIGIBLE_STATUSES.includes(o.status)),
    [filtered],
  );

  // Status counts for chips
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    STATUS_TABS.forEach((tab) => {
      counts[tab.key] = tab.key === 'all'
        ? orders.length
        : orders.filter((o: any) => o.status === tab.key).length;
    });
    return counts;
  }, [orders]);

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleAdvanceStatus = async (orderId: string, currentStatus: string, orderType?: string) => {
    const flow = getStatusFlow(orderType);
    const nextStatus = flow[currentStatus];
    if (!nextStatus) return;

    if (currentStatus === 'pending') {
      navigate(`/admin/orders/${orderId}`);
      return;
    }

    if (nextStatus === 'out_for_delivery') {
      setSelectedDeliveryPerson('');
      setDeliveryModal({ orderId, currentStatus });
      return;
    }

    try {
      await updateStatus({ id: orderId, status: nextStatus }).unwrap();
      notify.success('Status do pedido atualizado!');
    } catch {
      notify.error('Erro ao atualizar status do pedido.');
    }
  };

  const handleConfirmDelivery = async () => {
    if (!deliveryModal || !selectedDeliveryPerson) return;
    try {
      await updateStatus({
        id: deliveryModal.orderId,
        status: 'out_for_delivery',
        deliveryPersonId: selectedDeliveryPerson,
      }).unwrap();
      notify.success('Pedido enviado para entrega!');
    } catch {
      notify.error('Erro ao enviar pedido para entrega.');
    }
    setDeliveryModal(null);
    setSelectedDeliveryPerson('');
  };

  const handleCancel = async (orderId: string) => {
    try {
      await updateStatus({ id: orderId, status: 'cancelled' }).unwrap();
      notify.success('Pedido cancelado.');
    } catch {
      notify.error('Erro ao cancelar pedido.');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    const eligibleIds = eligibleFiltered.map((o: any) => o.id);
    if (selectedIds.length === eligibleIds.length && eligibleIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(eligibleIds);
    }
  };

  const handleBulkCancel = async () => {
    try {
      const result = await bulkOrderStatus({ action: 'cancel', ids: selectedIds }).unwrap();
      if (result.errors?.length) {
        notify.warning(`${result.affected} pedido(s) cancelado(s), ${result.errors.length} erro(s).`);
      } else {
        notify.success(`${result.affected} pedido(s) cancelado(s)!`);
      }
      setSelectedIds([]);
    } catch {
      notify.error('Erro ao cancelar pedidos.');
    } finally {
      setBulkCancelConfirm(false);
    }
  };

  const handleBulkStatusUpdate = async (status: string) => {
    try {
      const result = await bulkOrderStatus({ action: 'updateStatus', ids: selectedIds, status }).unwrap();
      if (result.errors?.length) {
        notify.warning(`${result.affected} pedido(s) atualizado(s), ${result.errors.length} erro(s).`);
      } else {
        notify.success(`${result.affected} pedido(s) atualizado(s)!`);
      }
      setSelectedIds([]);
    } catch {
      notify.error('Erro ao atualizar pedidos.');
    }
  };

  const activeDeliveryPersons = deliveryPersons.filter((p: any) => p.isActive);

  if (isLoading) return <ListPageSkeleton />;

  const allEligibleSelected = eligibleFiltered.length > 0 && selectedIds.length === eligibleFiltered.length;
  const someSelected = selectedIds.length > 0;
  const isFiltering = !!(search || statusFilter !== 'all');

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Pedidos"
        description={
          orders.length > 0
            ? `${orders.length} pedido${orders.length !== 1 ? 's' : ''} no total`
            : undefined
        }
      />

      {/* Status filter chips */}
      <StatusChips
        activeTab={statusFilter}
        onChange={setStatusFilter}
        counts={statusCounts}
      />

      {/* Search */}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por cliente ou número do pedido..."
        className="max-w-sm"
      />

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<ShoppingCart className="w-6 h-6" />}
            title="Nenhum pedido encontrado"
            description={
              isFiltering
                ? 'Tente outros termos ou limpe os filtros para ver todos os pedidos.'
                : 'Ainda não há pedidos registrados.'
            }
            action={
              isFiltering ? (
                <Button
                  variant="outline"
                  onClick={() => { setSearch(''); setStatusFilter('all'); }}
                >
                  Limpar filtros
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {/* Select-all */}
                  <th className="w-10 px-3 py-3">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {allEligibleSelected ? (
                        <CheckSquare className="w-4 h-4 text-primary" />
                      ) : someSelected ? (
                        <Minus className="w-4 h-4 text-primary" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Pedido
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Itens
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tempo
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Data
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((order: any) => {
                  const isEligible = BULK_ELIGIBLE_STATUSES.includes(order.status);
                  const isSelected = selectedIds.includes(order.id);
                  return (
                    <OrderRow
                      key={order.id}
                      order={order}
                      isSelected={isSelected}
                      isEligible={isEligible}
                      isUpdating={isUpdating}
                      onToggleSelect={toggleSelect}
                      onAdvanceStatus={handleAdvanceStatus}
                      onCancel={handleCancel}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {filtered.length} pedido{filtered.length !== 1 ? 's' : ''}
              {isFiltering && orders.length !== filtered.length && (
                <> de {orders.length} total</>
              )}
            </span>
            {someSelected && (
              <span className="text-xs text-muted-foreground">
                {selectedIds.length} selecionado{selectedIds.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {someSelected && hasPermission('order:update') && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl bg-gray-900 px-5 py-2.5 text-white shadow-2xl ring-1 ring-white/10">
          <span className="text-xs font-semibold text-gray-300 whitespace-nowrap pr-1">
            {selectedIds.length} selecionado{selectedIds.length !== 1 ? 's' : ''}
          </span>
          <div className="w-px h-5 bg-gray-700 mx-1" />
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-gray-800 hover:text-white text-xs"
            onClick={() => handleBulkStatusUpdate('preparing')}
            disabled={isBulkLoading}
          >
            <ChefHat className="w-3.5 h-3.5" />
            Preparando
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-gray-800 hover:text-white text-xs"
            onClick={() => handleBulkStatusUpdate('ready')}
            disabled={isBulkLoading}
          >
            <Package className="w-3.5 h-3.5" />
            Pronto
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-red-400 hover:bg-red-900/30 hover:text-red-300 text-xs"
            onClick={() => setBulkCancelConfirm(true)}
            disabled={isBulkLoading}
          >
            <XCircle className="w-3.5 h-3.5" />
            Cancelar
          </Button>
          <button
            onClick={() => setSelectedIds([])}
            className="ml-1 p-1.5 rounded-lg hover:bg-gray-800 transition-colors text-gray-400 hover:text-white"
            title="Desmarcar todos"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bulk Cancel Confirm */}
      <ConfirmDialog
        open={bulkCancelConfirm}
        onClose={() => setBulkCancelConfirm(false)}
        onConfirm={handleBulkCancel}
        title="Cancelar Pedidos"
        message={`Tem certeza que deseja cancelar ${selectedIds.length} pedido(s)? Esta acao nao pode ser desfeita.`}
        confirmLabel="Cancelar Todos"
        loading={isBulkLoading}
      />

      {/* Modal: Select Delivery Person */}
      {deliveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDeliveryModal(null)} />
          <div
            className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && selectedDeliveryPerson && !isUpdating) {
                handleConfirmDelivery();
              }
            }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" />
                <h3 className="text-base font-semibold text-foreground">Selecionar Entregador</h3>
              </div>
              <button
                onClick={() => setDeliveryModal(null)}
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
              <Button variant="outline" onClick={() => setDeliveryModal(null)}>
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
