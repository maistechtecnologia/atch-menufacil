import { useState, useMemo, useEffect, useRef } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Receipt,
  XCircle,
  Calendar,
  Truck,
  Timer,
  Filter,
  X,
  DollarSign,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useGetDashboardDataQuery, useGetDeliveryPersonsQuery, useGetUnitsQuery, useGetCashRegisterHistoryQuery } from '@/api/adminApi';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatPrice } from '@/utils/formatPrice';
import { formatPhone } from '@/utils/formatPhone';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setSelectedUnit, selectSelectedUnitId } from '@/store/slices/uiSlice';
import { baseApi } from '@/api/baseApi';
import { usePermission } from '@/hooks/usePermission';
import { cn } from '@/utils/cn';

// Chart colors via CSS custom properties — never hardcoded hex
const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-1))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-5))',
];

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'pending', label: 'Pendente' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'preparing', label: 'Preparando' },
  { value: 'ready', label: 'Pronto' },
  { value: 'out_for_delivery', label: 'Em Entrega' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'cancelled', label: 'Cancelado' },
];

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  preparing: 'Preparando',
  ready: 'Pronto',
  out_for_delivery: 'Em Entrega',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
};

const PAYMENT_OPTIONS = [
  { value: '', label: 'Todas as formas' },
  { value: 'pix', label: 'PIX' },
  { value: 'credit_card', label: 'Cartão de Crédito' },
  { value: 'debit_card', label: 'Cartão de Débito' },
  { value: 'cash', label: 'Dinheiro' },
];

const PAYMENT_LABELS: Record<string, string> = {
  pix: 'PIX',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  cash: 'Dinheiro',
};

const tooltipStyle = {
  borderRadius: '10px',
  border: '1px solid hsl(var(--border))',
  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)',
  backgroundColor: 'hsl(var(--card))',
  color: 'hsl(var(--foreground))',
  fontSize: '12px',
};

type RangePreset = '7d' | '30d' | 'month' | 'custom';

function getDateRange(preset: RangePreset, customStart: string, customEnd: string) {
  const now = new Date();
  let since: string;
  let until: string = now.toISOString().split('T')[0];

  switch (preset) {
    case '7d': {
      const d = new Date(now);
      d.setDate(now.getDate() - 6);
      since = d.toISOString().split('T')[0];
      break;
    }
    case '30d': {
      const d = new Date(now);
      d.setDate(now.getDate() - 29);
      since = d.toISOString().split('T')[0];
      break;
    }
    case 'month': {
      since = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      break;
    }
    case 'custom':
      since = customStart || until;
      until = customEnd || until;
      break;
  }

  return { since, until };
}

const selectClass =
  'px-3 py-2 border border-border rounded-xl text-sm bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors';

/** Reports loading skeleton */
function ReportsSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-52" />
        </div>
      </div>
      {/* Filters skeleton */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <Skeleton className="h-9 w-80 rounded-xl" />
        <Skeleton className="h-9 w-full rounded-xl" />
      </div>
      {/* Metric strip skeleton */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex divide-x divide-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-1 p-5 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
      {/* Charts row skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-56 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Reports() {
  const [preset, setPreset] = useState<RangePreset>('month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [deliveryPersonFilter, setDeliveryPersonFilter] = useState('');
  const [unitFilter, setUnitFilter] = useState('');

  const { data: cashHistory = [] } = useGetCashRegisterHistoryQuery();

  const dispatch = useAppDispatch();
  const selectedUnitId = useAppSelector(selectSelectedUnitId);
  const { hasModule } = usePermission();
  const showUnitFilter = hasModule('multiUnit');
  const { data: units } = useGetUnitsQuery(undefined, { skip: !showUnitFilter });
  const originalUnitRef = useRef(selectedUnitId);

  const handleUnitFilterChange = (value: string) => {
    setUnitFilter(value);
    if (value === 'all') {
      dispatch(setSelectedUnit(null));
    } else if (value) {
      dispatch(setSelectedUnit(value));
    } else {
      dispatch(setSelectedUnit(originalUnitRef.current));
    }
    dispatch(baseApi.util.invalidateTags(['Dashboard']));
  };

  // Restore original unit when leaving page
  useEffect(() => {
    const original = originalUnitRef.current;
    return () => {
      if (original) {
        dispatch(setSelectedUnit(original));
      }
    };
  }, [dispatch]);

  const range = useMemo(() => getDateRange(preset, customStart, customEnd), [preset, customStart, customEnd]);

  const queryParams = useMemo(() => ({
    ...range,
    ...(statusFilter && { status: statusFilter }),
    ...(paymentFilter && { paymentMethod: paymentFilter }),
    ...(deliveryPersonFilter && { deliveryPersonId: deliveryPersonFilter }),
  }), [range, statusFilter, paymentFilter, deliveryPersonFilter]);

  const { data: dashboard, isLoading, isFetching } = useGetDashboardDataQuery(queryParams, { refetchOnMountOrArgChange: true });
  const { data: allDeliveryPersons = [] } = useGetDeliveryPersonsQuery();

  const activeFiltersCount = [statusFilter, paymentFilter, deliveryPersonFilter, unitFilter].filter(Boolean).length;

  const clearFilters = () => {
    setStatusFilter('');
    setPaymentFilter('');
    setDeliveryPersonFilter('');
    setUnitFilter('');
  };

  if (isLoading) return <ReportsSkeleton />;

  const totalRevenue = Number(dashboard?.totals?.totalRevenue || 0);
  const totalOrders = Number(dashboard?.totals?.totalOrders || 0);
  const cancelledOrders = Number(dashboard?.totals?.cancelledOrders || 0);
  const deliveredOrders = Number(dashboard?.totals?.deliveredOrders || 0);
  const totalDeliveryFee = Number(dashboard?.totals?.totalDeliveryFee || 0);
  const totalDiscount = Number(dashboard?.totals?.totalDiscount || 0);
  const validOrders = totalOrders - cancelledOrders;
  const avgTicket = validOrders > 0 ? totalRevenue / validOrders : 0;
  const cancellationRate = totalOrders > 0 ? ((cancelledOrders / totalOrders) * 100).toFixed(1) : '0.0';

  const revenueData = (dashboard?.daily || []).map((d: any) => ({
    date: new Date(d.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    revenue: Number(d.revenue),
  }));

  const ordersChartData = (dashboard?.daily || []).map((d: any) => ({
    date: new Date(d.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    pedidos: Number(d.orders),
  }));

  const byStatus = (dashboard?.byStatus || []).map((s: any) => ({
    name: STATUS_LABELS[s.status] || s.status,
    count: Number(s.count),
    revenue: Number(s.revenue),
  }));

  const byPayment = (dashboard?.byPaymentMethod || []).map((p: any) => ({
    name: PAYMENT_LABELS[p.method] || p.method,
    count: Number(p.count),
    revenue: Number(p.revenue),
  }));

  const totalPaymentCount = byPayment.reduce((s: number, p: any) => s + p.count, 0);

  const topProducts = (dashboard?.topProducts || []).map((p: any) => ({
    name: p.name,
    quantity: Number(p.quantity),
    revenue: Number(p.revenue),
  }));

  const totalProductQty = topProducts.reduce((s: number, p: any) => s + p.quantity, 0);

  const deliveryPersons = (dashboard?.deliveryPersons || []).map((dp: any) => ({
    id: dp.id,
    name: dp.name,
    phone: dp.phone,
    vehicle: dp.vehicle,
    totalDeliveries: Number(dp.totalDeliveries),
    totalValue: Number(dp.totalValue),
    avgDeliveryMinutes: Number(dp.avgDeliveryMinutes) || 0,
  }));

  const totalDPDeliveries = deliveryPersons.reduce((s: number, d: any) => s + d.totalDeliveries, 0);

  // Metric strip items
  const metrics = [
    {
      label: 'Receita Total',
      value: formatPrice(totalRevenue),
      icon: TrendingUp,
      iconClass: 'text-primary',
      sub: null,
    },
    {
      label: 'Total de Pedidos',
      value: String(totalOrders),
      icon: ShoppingBag,
      iconClass: 'text-primary',
      sub: `${deliveredOrders} entregues`,
    },
    {
      label: 'Ticket Médio',
      value: formatPrice(avgTicket),
      icon: Receipt,
      iconClass: 'text-primary',
      sub: null,
    },
    {
      label: 'Cancelamentos',
      value: `${cancellationRate}%`,
      icon: XCircle,
      iconClass: 'text-red-600',
      sub: `${cancelledOrders} pedido(s)`,
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Relatórios</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Analise o desempenho do seu restaurante</p>
        </div>
        {isFetching && !isLoading && (
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Atualizando...
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
        {/* Period */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground shrink-0">
            <Calendar className="w-3.5 h-3.5" />
            Período:
          </div>
          <div className="flex items-center gap-0.5 bg-muted/60 rounded-xl p-1 w-fit">
            {([
              { value: '7d' as RangePreset, label: '7 dias' },
              { value: '30d' as RangePreset, label: '30 dias' },
              { value: 'month' as RangePreset, label: 'Este mês' },
              { value: 'custom' as RangePreset, label: 'Personalizado' },
            ]).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPreset(opt.value)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150',
                  preset === opt.value
                    ? 'bg-primary text-white'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-3 py-1.5 border border-border rounded-lg text-xs bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
              />
              <span className="text-muted-foreground text-xs">até</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-3 py-1.5 border border-border rounded-lg text-xs bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
              />
            </div>
          )}
        </div>

        {/* Additional Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-3 border-t border-border">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground shrink-0">
            <Filter className="w-3.5 h-3.5" />
            Filtros:
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className={selectClass}>
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            <select value={deliveryPersonFilter} onChange={(e) => setDeliveryPersonFilter(e.target.value)} className={selectClass}>
              <option value="">Todos os entregadores</option>
              {allDeliveryPersons.filter((dp: any) => dp.isActive).map((dp: any) => (
                <option key={dp.id} value={dp.id}>{dp.name}</option>
              ))}
            </select>

            {showUnitFilter && units && units.length > 1 && (
              <select value={unitFilter} onChange={(e) => handleUnitFilterChange(e.target.value)} className={selectClass}>
                <option value="">Unidade atual</option>
                <option value="all">Todas as unidades</option>
                {units.map((u: any) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            )}

            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Limpar ({activeFiltersCount})
              </button>
            )}
          </div>
        </div>

        {/* Active filter badges */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap gap-2">
            {statusFilter && (
              <Badge className="bg-primary-50 text-primary-700 inline-flex items-center gap-1">
                Status: {STATUS_LABELS[statusFilter]}
                <button onClick={() => setStatusFilter('')} className="ml-1 hover:opacity-70"><X className="w-3 h-3" /></button>
              </Badge>
            )}
            {paymentFilter && (
              <Badge className="bg-chart-4/10 text-foreground inline-flex items-center gap-1">
                Pagamento: {PAYMENT_LABELS[paymentFilter]}
                <button onClick={() => setPaymentFilter('')} className="ml-1 hover:opacity-70"><X className="w-3 h-3" /></button>
              </Badge>
            )}
            {deliveryPersonFilter && (
              <Badge className="bg-primary-50 text-primary-700 inline-flex items-center gap-1">
                Entregador: {allDeliveryPersons.find((dp: any) => dp.id === deliveryPersonFilter)?.name || '...'}
                <button onClick={() => setDeliveryPersonFilter('')} className="ml-1 hover:opacity-70"><X className="w-3 h-3" /></button>
              </Badge>
            )}
            {unitFilter && (
              <Badge className="bg-primary-50 text-primary-700 inline-flex items-center gap-1">
                Unidade: {unitFilter === 'all' ? 'Todas' : units?.find((u: any) => u.id === unitFilter)?.name || '...'}
                <button onClick={() => handleUnitFilterChange('')} className="ml-1 hover:opacity-70"><X className="w-3 h-3" /></button>
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Metric strip with dividers — mirrors Dashboard pattern */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
          {metrics.map((m, idx) => {
            const Icon = m.icon;
            const isLast = idx === metrics.length - 1;
            return (
              <div
                key={m.label}
                className={cn(
                  'flex-1 px-5 py-4',
                  !isLast && 'border-b border-border sm:border-b-0',
                )}
              >
                <span className={cn('text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5', m.iconClass)}>
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </span>
                <p className="text-2xl font-bold tracking-tight text-foreground mt-1">{m.value}</p>
                {m.sub && <p className="text-xs text-muted-foreground mt-0.5">{m.sub}</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Receita por Dia</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Evolução da receita no período</p>
          </div>
          <div className="h-64">
            {revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradRevenueR" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `R$${v}`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatPrice(value), 'Receita']} />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--chart-1))" strokeWidth={2} fillOpacity={1} fill="url(#gradRevenueR)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <TrendingUp className="w-7 h-7 opacity-25" />
                <p className="text-sm">Sem dados no período</p>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Pedidos por Dia</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Volume de pedidos diários</p>
          </div>
          <div className="h-64">
            {ordersChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordersChartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="pedidos" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="Pedidos" opacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <ShoppingBag className="w-7 h-7 opacity-25" />
                <p className="text-sm">Sem dados no período</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Top Products */}
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-1">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Produtos Mais Vendidos</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Ranking por quantidade</p>
          </div>
          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.map((p: any, i: number) => {
                const pct = totalProductQty > 0 ? ((p.quantity / totalProductQty) * 100).toFixed(1) : '0';
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-primary-100 text-primary text-[10px] font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                        <p className="text-sm font-semibold text-foreground ml-2 shrink-0 tabular-nums">{formatPrice(p.revenue)}</p>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <div className="flex-1 bg-muted rounded-full h-1.5 mr-3">
                          <div className="bg-primary rounded-full h-1.5 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0 tabular-nums">{p.quantity} un ({pct}%)</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground">
              <ShoppingBag className="w-7 h-7 opacity-25" />
              <p className="text-sm">Sem vendas no período</p>
            </div>
          )}
        </div>

        {/* Payment Methods */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Formas de Pagamento</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Distribuição por método</p>
          </div>
          {byPayment.length > 0 ? (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byPayment} cx="50%" cy="50%" innerRadius={40} outerRadius={66} paddingAngle={4} dataKey="count" nameKey="name">
                      {byPayment.map((_: any, index: number) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(value: number, name: string) => [`${value} pedido(s)`, name]} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2">
                {byPayment.map((p: any, i: number) => {
                  const pct = totalPaymentCount > 0 ? ((p.count / totalPaymentCount) * 100).toFixed(1) : '0';
                  return (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="text-foreground">{p.name}</span>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="font-semibold text-foreground">{formatPrice(p.revenue)}</span>
                        <span className="text-muted-foreground ml-2">({pct}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground">
              <Receipt className="w-7 h-7 opacity-25" />
              <p className="text-sm">Sem dados de pagamento</p>
            </div>
          )}
        </div>

        {/* Order Status Breakdown */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Pedidos por Status</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Distribuição e receita por etapa</p>
          </div>
          {byStatus.length > 0 ? (
            <div className="space-y-3">
              {byStatus.map((s: any, i: number) => {
                const pct = totalOrders > 0 ? ((s.count / totalOrders) * 100).toFixed(1) : '0';
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-foreground font-medium">{s.name}</span>
                      <span className="text-muted-foreground tabular-nums">{s.count} ({pct}%)</span>
                    </div>
                    <div className="bg-muted rounded-full h-1.5">
                      <div className="bg-primary rounded-full h-1.5 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 text-right tabular-nums">{formatPrice(s.revenue)}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground">
              <XCircle className="w-7 h-7 opacity-25" />
              <p className="text-sm">Sem dados no período</p>
            </div>
          )}
        </div>
      </div>

      {/* Delivery Person Stats */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Truck className="w-4 h-4 text-primary" />
            Entregas por Entregador
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Quantidade, valor, porcentagem e tempo médio de entrega no período</p>
        </div>
        {deliveryPersons.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Entregador</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Veículo</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Entregas</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">% do Total</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Valor Total</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tempo Médio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {deliveryPersons.map((dp: any) => {
                  const pct = totalDPDeliveries > 0 ? ((dp.totalDeliveries / totalDPDeliveries) * 100).toFixed(1) : '0';
                  return (
                    <tr key={dp.id} className="hover:bg-muted/40 transition-colors">
                      <td className="px-5 py-3">
                        <p className="text-sm font-medium text-foreground">{dp.name}</p>
                        <p className="text-xs text-muted-foreground">{formatPhone(dp.phone)}</p>
                      </td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{dp.vehicle || '—'}</td>
                      <td className="px-5 py-3 text-center">
                        <span className="text-sm font-bold text-foreground tabular-nums">{dp.totalDeliveries}</span>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-16 bg-muted rounded-full h-1.5">
                            <div className="bg-primary rounded-full h-1.5 transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-sm font-medium text-muted-foreground tabular-nums">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="text-sm font-semibold text-foreground tabular-nums">{formatPrice(dp.totalValue)}</span>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-foreground tabular-nums">
                          <Timer className="w-3.5 h-3.5 text-muted-foreground" />
                          {dp.avgDeliveryMinutes > 0 ? `${dp.avgDeliveryMinutes}min` : '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {/* Totals row */}
                <tr className="bg-muted/50 font-semibold">
                  <td className="px-5 py-3 text-sm text-foreground" colSpan={2}>Total</td>
                  <td className="px-5 py-3 text-center text-sm text-foreground tabular-nums">{totalDPDeliveries}</td>
                  <td className="px-5 py-3 text-center text-sm text-foreground">100%</td>
                  <td className="px-5 py-3 text-right text-sm text-foreground tabular-nums">
                    {formatPrice(deliveryPersons.reduce((s: number, d: any) => s + d.totalValue, 0))}
                  </td>
                  <td className="px-5 py-3" />
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center">
            <Truck className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-25" />
            <p className="text-sm text-muted-foreground">Nenhuma entrega no período selecionado</p>
          </div>
        )}
      </Card>

      {/* Closing Summary */}
      <Card className="p-6">
        <h2 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-primary" />
          Fechamento do Período
        </h2>
        <p className="text-xs text-muted-foreground mb-5">Detalhamento financeiro completo</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Financial */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Resumo Financeiro</h3>
            <div className="space-y-0">
              {[
                { label: 'Receita Bruta (s/ cancelados)', value: formatPrice(totalRevenue), color: 'text-foreground' },
                { label: 'Taxa de Entrega', value: formatPrice(totalDeliveryFee), color: 'text-foreground' },
                { label: 'Descontos', value: `-${formatPrice(totalDiscount)}`, color: 'text-red-600' },
                { label: 'Total de Pedidos', value: String(totalOrders), color: 'text-foreground' },
                { label: 'Pedidos Válidos', value: `${validOrders} (${totalOrders > 0 ? ((validOrders / totalOrders) * 100).toFixed(1) : 0}%)`, color: 'text-foreground' },
                { label: 'Entregues', value: `${deliveredOrders} (${totalOrders > 0 ? ((deliveredOrders / totalOrders) * 100).toFixed(1) : 0}%)`, color: 'text-primary' },
                { label: 'Cancelados', value: `${cancelledOrders} (${cancellationRate}%)`, color: 'text-red-600' },
                { label: 'Ticket Médio', value: formatPrice(avgTicket), color: 'text-foreground' },
              ].map((row, i) => (
                <div key={i} className="flex justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <span className={cn('text-sm font-semibold tabular-nums', row.color)}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* By Payment */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Por Forma de Pagamento</h3>
            <div className="space-y-0">
              {byPayment.map((p: any, i: number) => {
                const pct = totalPaymentCount > 0 ? ((p.count / totalPaymentCount) * 100).toFixed(1) : '0';
                return (
                  <div key={i} className="flex justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">{p.name}</span>
                    <div className="text-right tabular-nums">
                      <span className="text-sm font-semibold text-foreground">{formatPrice(p.revenue)}</span>
                      <span className="text-xs text-muted-foreground ml-2">{p.count} · {pct}%</span>
                    </div>
                  </div>
                );
              })}
              {byPayment.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">Sem dados de pagamento</p>
              )}
            </div>
          </div>

          {/* By Status */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Por Status</h3>
            <div className="space-y-0">
              {byStatus.map((s: any, i: number) => {
                const pct = totalOrders > 0 ? ((s.count / totalOrders) * 100).toFixed(1) : '0';
                return (
                  <div key={i} className="flex justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">{s.name}</span>
                    <div className="text-right tabular-nums">
                      <span className="text-sm font-semibold text-foreground">{formatPrice(s.revenue)}</span>
                      <span className="text-xs text-muted-foreground ml-2">{s.count} · {pct}%</span>
                    </div>
                  </div>
                );
              })}
              {byStatus.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">Sem dados de status</p>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Cash Register History */}
      {cashHistory.length > 0 && (
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            Histórico de Caixas
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 text-xs font-semibold text-muted-foreground">Abertura</th>
                  <th className="text-left py-2 text-xs font-semibold text-muted-foreground">Fechamento</th>
                  <th className="text-left py-2 text-xs font-semibold text-muted-foreground">Operador</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Abertura R$</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Fechamento R$</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Dinheiro</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Crédito</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Débito</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">PIX</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Pedidos</th>
                  <th className="text-right py-2 text-xs font-semibold text-muted-foreground">Total</th>
                </tr>
              </thead>
              <tbody>
                {cashHistory.map((reg: any) => {
                  const grandTotal = Number(reg.totalCash) + Number(reg.totalCredit) + Number(reg.totalDebit) + Number(reg.totalPix);
                  return (
                    <tr key={reg.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="py-2 text-xs tabular-nums">{new Date(reg.openedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="py-2 text-xs tabular-nums">{reg.closedAt ? new Date(reg.closedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                      <td className="py-2 text-xs">{reg.openedByUser?.name || '—'}</td>
                      <td className="py-2 text-right text-xs tabular-nums">{formatPrice(reg.openingBalance)}</td>
                      <td className="py-2 text-right text-xs tabular-nums">{formatPrice(reg.closingBalance)}</td>
                      <td className="py-2 text-right text-xs text-primary tabular-nums">{formatPrice(reg.totalCash)}</td>
                      <td className="py-2 text-right text-xs tabular-nums">{formatPrice(reg.totalCredit)}</td>
                      <td className="py-2 text-right text-xs tabular-nums">{formatPrice(reg.totalDebit)}</td>
                      <td className="py-2 text-right text-xs tabular-nums">{formatPrice(reg.totalPix)}</td>
                      <td className="py-2 text-right text-xs font-medium tabular-nums">{reg.ordersCount}</td>
                      <td className="py-2 text-right text-xs font-bold text-primary tabular-nums">{formatPrice(grandTotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

