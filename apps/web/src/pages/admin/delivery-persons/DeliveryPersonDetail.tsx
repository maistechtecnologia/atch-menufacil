import { Link, useParams } from 'react-router-dom';
import {
  Truck,
  Phone,
  Clock,
  ShoppingCart,
  Check,
  ChefHat,
  Package,
  XCircle,
  Pencil,
  PackageCheck,
  PackageX,
} from 'lucide-react';
import { useGetDeliveryPersonQuery } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DetailPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatPrice } from '@/utils/formatPrice';
import { formatPhone } from '@/utils/formatPhone';

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'secondary'; icon: React.ReactNode }> = {
  pending: { label: 'Pendente', variant: 'warning', icon: <Clock className="w-3 h-3" /> },
  confirmed: { label: 'Confirmado', variant: 'info', icon: <Check className="w-3 h-3" /> },
  preparing: { label: 'Preparando', variant: 'info', icon: <ChefHat className="w-3 h-3" /> },
  ready: { label: 'Pronto', variant: 'success', icon: <Package className="w-3 h-3" /> },
  out_for_delivery: { label: 'Em Entrega', variant: 'info', icon: <Truck className="w-3 h-3" /> },
  delivered: { label: 'Entregue', variant: 'success', icon: <Check className="w-3 h-3" /> },
  cancelled: { label: 'Cancelado', variant: 'danger', icon: <XCircle className="w-3 h-3" /> },
};

export default function DeliveryPersonDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: person, isLoading } = useGetDeliveryPersonQuery(id!);

  if (isLoading || !person) return <DetailPageSkeleton />;

  const activeOrders = person.orders?.filter(
    (o: any) => o.status === 'out_for_delivery' || o.status === 'ready',
  ) || [];
  const completedOrders = person.orders?.filter(
    (o: any) => o.status === 'delivered',
  ) || [];
  const allOrders = person.orders || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={person.name}
        backTo="/admin/delivery-persons"
        actions={
          <Link to={`/admin/delivery-persons/${id}/edit`}>
            <Button variant="outline">
              <Pencil className="w-4 h-4" />
              Editar
            </Button>
          </Link>
        }
      />

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Truck className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground tabular-nums">{allOrders.length}</p>
              <p className="text-xs text-muted-foreground leading-tight">Total de pedidos</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
              <PackageCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground tabular-nums">{completedOrders.length}</p>
              <p className="text-xs text-muted-foreground leading-tight">Entregas realizadas</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="w-4 h-4 text-amber-600" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground tabular-nums">{activeOrders.length}</p>
              <p className="text-xs text-muted-foreground leading-tight">Pedidos ativos</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
              <PackageX className="w-4 h-4 text-red-600" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold text-foreground tabular-nums">
                {allOrders.filter((o: any) => o.status === 'cancelled').length}
              </p>
              <p className="text-xs text-muted-foreground leading-tight">Cancelados</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info Card */}
        <Card className="p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Informacoes
            </h2>
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-sm text-foreground">
                <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>{formatPhone(person.phone)}</span>
              </div>
              {person.vehicle && (
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <Truck className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span>{person.vehicle}</span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-1 border-t border-border">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Status
            </h2>
            {person.isActive ? (
              <Badge variant="success">Ativo</Badge>
            ) : (
              <Badge variant="default">Inativo</Badge>
            )}
          </div>
        </Card>

        {/* Orders History */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 px-6 py-4 border-b border-border">
              <ShoppingCart className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">
                Historico de Pedidos
              </h2>
              {allOrders.length > 0 && (
                <Badge variant="secondary" className="ml-auto">
                  {allOrders.length}
                </Badge>
              )}
            </div>

            {allOrders.length === 0 ? (
              <EmptyState
                icon={<ShoppingCart className="w-6 h-6" />}
                title="Nenhum pedido atribuido"
                description="Este entregador ainda nao possui pedidos atribuidos."
              />
            ) : (
              <div className="divide-y divide-border/60">
                {allOrders.map((order: any) => {
                  const config = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
                  return (
                    <Link
                      key={order.id}
                      to={`/admin/orders/${order.id}`}
                      className="flex items-center justify-between px-6 py-4 hover:bg-muted/40 transition-colors group"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm text-foreground">
                            #{order.orderNumber}
                          </p>
                          <Badge variant={config.variant}>
                            {config.icon}
                            <span className="ml-1">{config.label}</span>
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {order.customer?.name || 'Cliente'}
                          {' — '}
                          {new Date(order.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-foreground ml-4 tabular-nums">
                        {formatPrice(order.total)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
