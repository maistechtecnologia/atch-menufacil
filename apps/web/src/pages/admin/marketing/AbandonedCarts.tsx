import {
  ShoppingCart,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import {
  useGetAbandonedCartsQuery,
  useGetAbandonedCartStatsQuery,
} from '@/api/adminApi';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';

// ── helpers ───────────────────────────────────────────────────────────────────

function timeAgo(date: string) {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays}d atrás`;
  if (diffHours > 0) return `${diffHours}h atrás`;
  return `${diffMins}min atrás`;
}

// ── skeleton ──────────────────────────────────────────────────────────────────

function AbandonedCartsSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      {/* metric strip */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex divide-x divide-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-1 p-5 space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
      {/* table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <Skeleton className="h-5 w-44" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-border last:border-0">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── component ─────────────────────────────────────────────────────────────────

export default function AbandonedCarts() {
  const { data: carts, isLoading } = useGetAbandonedCartsQuery();
  const { data: stats, isLoading: loadingStats } = useGetAbandonedCartStatsQuery();

  const isInitialLoad = isLoading && loadingStats;
  if (isInitialLoad) return <AbandonedCartsSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Carrinhos Abandonados"
        description="Acompanhe carrinhos não finalizados e oportunidades de recuperação"
      />

      {/* ── Metric strip (stats section) ── */}
      {!loadingStats && stats && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
            {/* Abandonados */}
            <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                <ShoppingCart className="w-3.5 h-3.5" />
                Abandonados
              </span>
              <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                {stats.totalAbandoned}
              </p>
            </div>

            {/* Recuperados */}
            <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                <RefreshCw className="w-3.5 h-3.5" />
                Recuperados
              </span>
              <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                {stats.totalRecovered}
              </p>
            </div>

            {/* Taxa de recuperação */}
            <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Taxa de Recuperação
              </span>
              <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                {stats.recoveryRate}%
              </p>
            </div>

            {/* Receita perdida */}
            <div className="flex-1 px-5 py-4">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                <DollarSign className="w-3.5 h-3.5" />
                Receita Perdida
              </span>
              <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                {formatPrice(stats.lostRevenue)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Carts table ── */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-border last:border-0">
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          ))}
        </div>
      ) : !carts || carts.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<ShoppingCart className="w-6 h-6" />}
            title="Nenhum carrinho abandonado"
            description="Quando clientes adicionarem itens ao carrinho sem finalizar o pedido, eles aparecerão aqui para acompanhamento."
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
            <ShoppingCart className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Carrinhos</h2>
            <span className="ml-auto text-xs text-muted-foreground">
              {carts.length} carrinho{carts.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Itens
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Abandonado
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Notificação
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {(carts as any[]).map((cart) => (
                  <tr key={cart.id} className="hover:bg-muted/40 transition-colors duration-100">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-foreground">{cart.customerName}</p>
                      <p className="text-xs text-muted-foreground">{cart.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-muted-foreground max-w-[220px] truncate">
                        {cart.itemsSummary}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                      {formatPrice(cart.total)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        <span className="text-xs">{timeAgo(cart.createdAt)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {cart.notificationSent ? (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3" />
                          Notificado
                        </Badge>
                      ) : (
                        <Badge variant="warning">
                          <AlertTriangle className="w-3 h-3" />
                          Pendente
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="lg:hidden divide-y divide-border/60">
            {(carts as any[]).map((cart) => (
              <div key={cart.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between mb-1.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{cart.customerName}</p>
                    <p className="text-xs text-muted-foreground">{cart.customerPhone}</p>
                  </div>
                  <span className="text-sm font-bold text-foreground tabular-nums">
                    {formatPrice(cart.total)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mb-2 truncate">
                  {cart.itemsSummary}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {timeAgo(cart.createdAt)}
                  </span>
                  {cart.notificationSent ? (
                    <span className={cn('text-xs flex items-center gap-1', 'text-emerald-700')}>
                      <CheckCircle2 className="w-3 h-3" />
                      Notificado
                    </span>
                  ) : (
                    <span className={cn('text-xs flex items-center gap-1', 'text-amber-700')}>
                      <AlertTriangle className="w-3 h-3" />
                      Pendente
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-5 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {carts.filter((c: any) => c.notificationSent).length} de {carts.length} carrinho{carts.length !== 1 ? 's' : ''} notificado{carts.filter((c: any) => c.notificationSent).length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
