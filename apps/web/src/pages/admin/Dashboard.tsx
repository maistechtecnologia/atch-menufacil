import { useState, useMemo } from 'react';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  XCircle,
  ArrowUp,
  ArrowDown,
  Calendar,
  AlertTriangle,
  ChevronRight,
  Package,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useGetAdvancedStatsQuery, useGetLowStockItemsQuery } from '@/api/adminApi';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

type DatePreset = 'today' | '7days' | '30days' | '90days' | 'custom';

function getDateRange(preset: DatePreset, customFrom?: string, customTo?: string) {
  const now = new Date();
  const to = now.toISOString().split('T')[0];

  if (preset === 'custom' && customFrom && customTo) {
    return { from: customFrom, to: customTo };
  }

  const daysMap: Record<string, number> = {
    today: 0,
    '7days': 7,
    '30days': 30,
    '90days': 90,
  };

  const days = daysMap[preset] ?? 7;
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  return { from: d.toISOString().split('T')[0], to };
}

const presets: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Hoje' },
  { key: '7days', label: '7 dias' },
  { key: '30days', label: '30 dias' },
  { key: '90days', label: '90 dias' },
  { key: 'custom', label: 'Personalizado' },
];

const tooltipStyle = {
  borderRadius: '10px',
  border: '1px solid hsl(var(--border))',
  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)',
  backgroundColor: 'hsl(var(--card))',
  color: 'hsl(var(--foreground))',
  fontSize: '12px',
};

/** Inline delta badge — green up, red down, restrained */
function DeltaBadge({ value, invert }: { value: number; invert?: boolean }) {
  if (value === 0) return null;
  const display = invert ? -value : value;
  const isPositive = display > 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-semibold rounded-full px-1.5 py-0.5',
        isPositive
          ? 'bg-primary-100 text-primary-700 dark:bg-primary/15 dark:text-primary'
          : 'bg-red-50 text-red-700 dark:bg-red-400/15 dark:text-red-300',
      )}
    >
      {isPositive ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

/** Mini sparkline — revenue bars only, last 7 values */
function Sparkline({ data }: { data: { revenue: number }[] }) {
  const vals = data.slice(-7).map((d) => d.revenue);
  const max = Math.max(...vals, 1);
  return (
    <div className="flex items-end gap-0.5 h-6 mt-2">
      {vals.map((v, i) => {
        const isLast = i === vals.length - 1;
        const pct = Math.round((v / max) * 100);
        return (
          <div
            key={i}
            style={{ height: `${Math.max(pct, 8)}%` }}
            className={cn(
              'flex-1 rounded-sm',
              isLast ? 'bg-primary' : 'bg-primary-100',
            )}
          />
        );
      })}
    </div>
  );
}

// Loading skeleton layout
function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-52" />
        </div>
        <Skeleton className="h-9 w-64 rounded-xl" />
      </div>
      {/* Metric strip */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex divide-x divide-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-1 p-5 space-y-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-3 w-16" />
              {i === 0 && <Skeleton className="h-6 w-full mt-1" />}
            </div>
          ))}
        </div>
      </div>
      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-52 w-full rounded-lg" />
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-36 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [preset, setPreset] = useState<DatePreset>('7days');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const { data: lowStockItems = [] } = useGetLowStockItemsQuery();

  const range = useMemo(
    () => getDateRange(preset, customFrom, customTo),
    [preset, customFrom, customTo],
  );

  const { data, isLoading } = useGetAdvancedStatsQuery(range, {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const revenue = Number(data?.revenue || 0);
  const orderCount = Number(data?.orderCount || 0);
  const avgTicket = Number(data?.avgTicket || 0);
  const cancelRate = Number(data?.cancelRate || 0);

  const trendData = (data?.ordersPerDay || []).map((d: any) => ({
    date: new Date(d.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    revenue: Number(d.revenue),
    pedidos: Number(d.count),
  }));

  const hourData = data?.ordersByHour || [];
  const topProducts = data?.topProducts || [];

  const peakHour = hourData.reduce(
    (best: any, h: any) => (h.count > (best?.count ?? 0) ? h : best),
    null,
  );
  const peakLabel = peakHour
    ? `Pico às ${String(peakHour.hour).padStart(2, '0')}h`
    : 'Pedidos por hora';

  const outOfStock = lowStockItems.filter((i: any) => Number(i.currentStock) === 0).length;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Visão geral do seu restaurante</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Preset pill strip */}
          <div className="flex items-center gap-0.5 bg-card border border-border rounded-xl p-1">
            {presets.map((p) => (
              <button
                key={p.key}
                onClick={() => setPreset(p.key)}
                className={cn(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-150',
                  preset === p.key
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-3 py-1.5 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <span className="text-xs text-muted-foreground">até</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-3 py-1.5 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Metric strip with dividers (no hero-metric card grid) ── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
          {/* Receita — with sparkline */}
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                Receita
              </span>
              <DeltaBadge value={data?.revenueComparison ?? 0} />
            </div>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {formatPrice(revenue)}
            </p>
            {trendData.length > 0 && <Sparkline data={trendData} />}
          </div>

          {/* Pedidos */}
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <ShoppingCart className="w-3.5 h-3.5" />
                Pedidos
              </span>
              <DeltaBadge value={data?.orderCountComparison ?? 0} />
            </div>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {orderCount}
            </p>
          </div>

          {/* Ticket médio */}
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Ticket médio
              </span>
              <DeltaBadge value={data?.avgTicketComparison ?? 0} />
            </div>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {formatPrice(avgTicket)}
            </p>
          </div>

          {/* Cancelados */}
          <div className="flex-1 px-5 py-4">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5" />
                Cancelados
              </span>
              {/* invert: lower is better */}
              <DeltaBadge value={data?.cancelRateComparison ?? 0} invert />
            </div>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {cancelRate.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* ── Charts row: Revenue/Orders (2/3) + Orders by Hour (1/3) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue & Orders area chart */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Receita &amp; Pedidos</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {preset === 'today' ? 'Hoje' : preset === '7days' ? 'Últimos 7 dias' : preset === '30days' ? 'Últimos 30 dias' : preset === '90days' ? 'Últimos 90 dias' : 'Período personalizado'}
            </p>
          </div>

          {trendData.length > 0 ? (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradOrders" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--chart-2))" stopOpacity={0.15} />
                        <stop offset="100%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="revenue"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `R$${v}`}
                    />
                    <YAxis
                      yAxisId="orders"
                      orientation="right"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: number, name: string) => [
                        name === 'revenue' ? formatPrice(value) : value,
                        name === 'revenue' ? 'Receita' : 'Pedidos',
                      ]}
                    />
                    <Area
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="revenue"
                      stroke="hsl(var(--chart-1))"
                      strokeWidth={2}
                      fill="url(#gradRevenue)"
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                    <Area
                      yAxisId="orders"
                      type="monotone"
                      dataKey="pedidos"
                      stroke="hsl(var(--chart-2))"
                      strokeWidth={2}
                      strokeDasharray="0"
                      fill="url(#gradOrders)"
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />
                  Receita
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="w-2.5 h-2.5 rounded-sm bg-accent-amber inline-block" />
                  Pedidos
                </span>
              </div>
            </>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <TrendingUp className="w-8 h-8 opacity-30" />
              <p className="text-sm">Sem dados no período</p>
            </div>
          )}
        </div>

        {/* Orders by Hour bar chart */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Pedidos por hora</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{peakLabel}</p>
          </div>

          {hourData.some((h: any) => h.count > 0) ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourData} margin={{ top: 4, right: 0, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="hour"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(h) => `${String(h).padStart(2, '0')}h`}
                    interval={3}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelFormatter={(h) => `${String(h).padStart(2, '0')}:00`}
                    formatter={(value: number) => [value, 'Pedidos']}
                  />
                  <Bar
                    dataKey="count"
                    fill="hsl(var(--chart-1))"
                    radius={[3, 3, 0, 0]}
                    name="Pedidos"
                    opacity={0.85}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <ShoppingCart className="w-7 h-7 opacity-30" />
              <p className="text-sm">Sem dados no período</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom row: Top Products + Low Stock ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top 5 Products */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Top 5 Produtos</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Mais vendidos no período</p>
          </div>

          {topProducts.length > 0 ? (
            <div className="divide-y divide-border">
              {topProducts.map((product: any, idx: number) => (
                <div key={idx} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="w-5 h-5 rounded-full bg-primary-100 text-primary text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <span className="flex-1 text-sm font-medium text-foreground truncate">
                    {product.name}
                  </span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">{product.count}x</span>
                  <span className="text-sm font-semibold text-foreground flex-shrink-0 tabular-nums">
                    {formatPrice(product.revenue)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-36 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Package className="w-7 h-7 opacity-30" />
              <p className="text-sm">Sem dados no período</p>
            </div>
          )}
        </div>

        {/* Low Stock Alert */}
        <div
          className={cn(
            'rounded-2xl border bg-card p-5 transition-shadow duration-150',
            lowStockItems.length > 0
              ? 'border-amber-200 cursor-pointer hover:shadow-md'
              : 'border-border',
          )}
          onClick={lowStockItems.length > 0 ? () => navigate('/admin/inventory/low-stock') : undefined}
          role={lowStockItems.length > 0 ? 'button' : undefined}
          tabIndex={lowStockItems.length > 0 ? 0 : undefined}
          onKeyDown={
            lowStockItems.length > 0
              ? (e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/admin/inventory/low-stock'); }
              : undefined
          }
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Estoque baixo</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {lowStockItems.length > 0
                  ? `${lowStockItems.length} ${lowStockItems.length === 1 ? 'item precisa' : 'itens precisam'} de reposição`
                  : 'Tudo em ordem'}
              </p>
            </div>
            {lowStockItems.length > 0 && (
              <div className="flex items-center gap-2">
                {outOfStock > 0 && (
                  <span className="text-xs font-semibold bg-red-50 text-red-700 rounded-full px-2 py-0.5">
                    {outOfStock} em falta
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </div>

          {lowStockItems.length > 0 ? (
            <div className="divide-y divide-border">
              {lowStockItems.slice(0, 5).map((item: any, idx: number) => {
                const isOut = Number(item.currentStock) === 0;
                return (
                  <div key={idx} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                      {item.minStock != null && (
                        <p className="text-xs text-muted-foreground">Mín. {item.minStock}</p>
                      )}
                    </div>
                    <span
                      className={cn(
                        'text-sm font-bold tabular-nums flex-shrink-0',
                        isOut ? 'text-red-600' : 'text-amber-600',
                      )}
                    >
                      {isOut ? 'Em falta' : item.currentStock}
                    </span>
                  </div>
                );
              })}
              {lowStockItems.length > 5 && (
                <p className="pt-2.5 text-xs text-muted-foreground">
                  +{lowStockItems.length - 5} itens adicionais
                </p>
              )}
            </div>
          ) : (
            <div className="h-28 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Package className="w-7 h-7 opacity-30" />
              <p className="text-sm">Estoque saudável</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
