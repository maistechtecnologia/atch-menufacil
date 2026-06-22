import { useState } from 'react';
import {
  DollarSign,
  ShoppingCart,
  Receipt,
  XCircle,
  UserPlus,
  UserCheck,
  Download,
  Package,
  Users,
  Truck,
  BarChart3,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';
import { env } from '@/config/env';
import {
  useGetAnalyticsOverviewQuery,
  useGetAnalyticsProductsQuery,
  useGetAnalyticsCustomersQuery,
  useGetAnalyticsDeliveryQuery,
} from '@/api/adminApi';

const TABS = [
  { key: 'overview', label: 'Visão Geral', icon: BarChart3 },
  { key: 'products', label: 'Produtos', icon: Package },
  { key: 'customers', label: 'Clientes', icon: Users },
  { key: 'delivery', label: 'Entregas', icon: Truck },
] as const;

type TabKey = (typeof TABS)[number]['key'];

// Chart colors using CSS custom properties — never hardcoded hex
const PIE_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(142 60% 55%)',
  'hsl(38 80% 65%)',
  'hsl(217 70% 65%)',
];

const SEGMENT_COLORS: Record<string, string> = {
  champions: 'hsl(var(--chart-1))',
  loyal: 'hsl(var(--chart-3))',
  atRisk: 'hsl(var(--chart-2))',
  lost: 'hsl(var(--chart-5))',
  new: 'hsl(var(--chart-4))',
};

const SEGMENT_LABELS: Record<string, string> = {
  champions: 'Campeoes',
  loyal: 'Fieis',
  atRisk: 'Em Risco',
  lost: 'Perdidos',
  new: 'Novos',
};

const tooltipStyle = {
  borderRadius: '10px',
  border: '1px solid hsl(var(--border))',
  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)',
  backgroundColor: 'hsl(var(--card))',
  color: 'hsl(var(--foreground))',
  fontSize: '12px',
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function getDefaultDateRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  };
}

/** Delta badge — mirrors Dashboard's DeltaBadge */
function DeltaBadge({ value, invert }: { value: number; invert?: boolean }) {
  if (value === 0) return null;
  const display = invert ? -value : value;
  const isPositive = display > 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-semibold rounded-full px-1.5 py-0.5',
        isPositive
          ? 'bg-primary-100 text-primary-700'
          : 'bg-red-50 text-red-700',
      )}
    >
      {isPositive ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

export default function AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [dateRange, setDateRange] = useState(getDefaultDateRange);

  const handleExport = async (type: string) => {
    const url = `${env.apiUrl}/analytics/export/csv?type=${type}&from=${dateRange.from}&to=${dateRange.to}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader title="Analytics" />

      {/* Date Range Picker */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted-foreground">De:</label>
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, from: e.target.value }))
            }
            className="px-3 py-1.5 border border-border rounded-lg text-sm bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted-foreground">Até:</label>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, to: e.target.value }))
            }
            className="px-3 py-1.5 border border-border rounded-lg text-sm bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 bg-card border border-border rounded-xl p-1 overflow-x-auto w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 whitespace-nowrap',
              activeTab === tab.key
                ? 'bg-primary text-white'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <OverviewTab dateRange={dateRange} onExport={() => handleExport('overview')} />
      )}
      {activeTab === 'products' && (
        <ProductsTab dateRange={dateRange} onExport={() => handleExport('products')} />
      )}
      {activeTab === 'customers' && (
        <CustomersTab dateRange={dateRange} onExport={() => handleExport('customers')} />
      )}
      {activeTab === 'delivery' && (
        <DeliveryTab dateRange={dateRange} onExport={() => handleExport('delivery')} />
      )}
    </div>
  );
}

// ─── KPI Strip (metric strip with dividers — not 4-equal-card grid) ──────────
interface KpiStripItem {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  current: number;
  previous: number;
  change: number;
  format?: 'currency' | 'number' | 'percent';
  invert?: boolean;
}

function KpiStrip({ items }: { items: KpiStripItem[] }) {
  const formatValue = (val: number, format: KpiStripItem['format']) => {
    if (format === 'currency') return formatCurrency(val);
    if (format === 'percent') return `${val.toFixed(1)}%`;
    return val.toLocaleString('pt-BR');
  };

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
        {items.map((item, idx) => {
          const Icon = item.icon;
          const isLast = idx === items.length - 1;
          return (
            <div
              key={item.title}
              className={cn(
                'flex-1 px-5 py-4',
                !isLast && 'border-b border-border sm:border-b-0',
              )}
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5" />
                  {item.title}
                </span>
                <DeltaBadge value={item.change} invert={item.invert} />
              </div>
              <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                {formatValue(item.current, item.format)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Anterior: {formatValue(item.previous, item.format)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────
function OverviewTab({
  dateRange,
  onExport,
}: {
  dateRange: { from: string; to: string };
  onExport: () => void;
}) {
  const { data, isLoading } = useGetAnalyticsOverviewQuery(dateRange);

  if (isLoading) return <AnalyticsSkeleton />;
  if (!data) return <ChartEmptyState label="Sem dados para o período selecionado" />;

  const statusData = Object.entries(data.ordersByStatus || {}).map(([key, value]) => ({
    name: STATUS_LABELS[key] || key,
    value: value as number,
  }));

  const paymentData = Object.entries(data.ordersByPayment || {}).map(([key, value]) => ({
    name: PAYMENT_LABELS[key] || key,
    value: value as number,
  }));

  const kpiItems: KpiStripItem[] = [
    { title: 'Receita', icon: DollarSign, format: 'currency', invert: false, ...data.revenue },
    { title: 'Pedidos', icon: ShoppingCart, ...data.orderCount },
    { title: 'Ticket Médio', icon: Receipt, format: 'currency', ...data.avgTicket },
    { title: 'Cancelamento', icon: XCircle, format: 'percent', invert: true, ...data.cancelRate },
    { title: 'Novos Clientes', icon: UserPlus, ...data.newCustomers },
    { title: 'Recorrentes', icon: UserCheck, ...data.returningCustomers },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Strip — metric strip with dividers */}
      <KpiStrip items={kpiItems} />

      {/* Revenue Trend */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Receita por Dia</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Evolução no período selecionado</p>
          </div>
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.revenueByDay} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="analyticsGradRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => {
                  const d = new Date(v + 'T00:00:00');
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number) => [formatCurrency(value), 'Receita']}
                labelFormatter={(label) => {
                  const d = new Date(label + 'T00:00:00');
                  return d.toLocaleDateString('pt-BR');
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="hsl(var(--chart-1))"
                strokeWidth={2}
                fill="url(#analyticsGradRevenue)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pie Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Pedidos por Status</h2>
          {statusData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmptyState label="Sem pedidos no período" compact />
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">
            Pedidos por Forma de Pagamento
          </h2>
          {paymentData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {paymentData.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmptyState label="Sem dados de pagamento" compact />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Products Tab ─────────────────────────────────────
function ProductsTab({
  dateRange,
  onExport,
}: {
  dateRange: { from: string; to: string };
  onExport: () => void;
}) {
  const { data, isLoading } = useGetAnalyticsProductsQuery(dateRange);

  if (isLoading) return <AnalyticsSkeleton />;
  if (!data) return <ChartEmptyState label="Sem dados de produtos no período" />;

  return (
    <div className="space-y-5">
      {/* Export button */}
      <div className="flex justify-end">
        <button
          onClick={onExport}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-muted-foreground bg-card border border-border hover:bg-muted transition-colors active:scale-95"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      {/* Top Products Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Top 10 Produtos</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Mais vendidos no período</p>
        </div>
        {data.topProducts && data.topProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Produto
                  </th>
                  <th className="text-left py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Categoria
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Qtd
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Receita
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.topProducts?.map((p: any, i: number) => (
                  <tr key={p.id || i} className="hover:bg-muted/40 transition-colors">
                    <td className="py-3 px-5 font-medium text-foreground">{p.name}</td>
                    <td className="py-3 px-5 text-muted-foreground">{p.category ?? '—'}</td>
                    <td className="py-3 px-5 text-right text-foreground tabular-nums">{p.quantity ?? 0}</td>
                    <td className="py-3 px-5 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrency(p.revenue ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Nenhum produto vendido neste período. Verifique os filtros de data.
          </div>
        )}
      </div>

      {/* Category Breakdown Chart */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-foreground">Receita por Categoria</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Distribuição de receita por categoria de produto</p>
        </div>
        {data.categoryBreakdown && data.categoryBreakdown.length > 0 ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryBreakdown} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCurrency(v)}
                  tick={{ fontSize: 11 }}
                  stroke="hsl(var(--muted-foreground))"
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  tick={{ fontSize: 11 }}
                  width={120}
                  stroke="hsl(var(--muted-foreground))"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: number) => [formatCurrency(value), 'Receita']}
                />
                <Bar dataKey="revenue" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <ChartEmptyState label="Sem categorias para exibir" compact />
        )}
      </div>

      {/* Profitability Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Lucratividade</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Receita, custo e margem por produto</p>
        </div>
        {data.profitability && data.profitability.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Produto
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Receita
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Custo
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Margem
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Margem %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.profitability?.map((p: any, i: number) => (
                  <tr key={p.id || i} className="hover:bg-muted/40 transition-colors">
                    <td className="py-3 px-5 font-medium text-foreground">{p.name}</td>
                    <td className="py-3 px-5 text-right text-foreground tabular-nums">
                      {formatCurrency(p.revenue ?? 0)}
                    </td>
                    <td className="py-3 px-5 text-right text-muted-foreground tabular-nums">
                      {formatCurrency(p.cost ?? 0)}
                    </td>
                    <td className="py-3 px-5 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrency(p.margin ?? 0)}
                    </td>
                    <td
                      className={cn(
                        'py-3 px-5 text-right font-semibold tabular-nums',
                        p.marginPercent < 30 ? 'text-red-600' : 'text-primary',
                      )}
                    >
                      {(p.marginPercent ?? 0).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Dados de lucratividade indisponíveis para o período.
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Customers Tab ────────────────────────────────────
function CustomersTab({
  dateRange,
  onExport,
}: {
  dateRange: { from: string; to: string };
  onExport: () => void;
}) {
  const { data, isLoading } = useGetAnalyticsCustomersQuery(dateRange);

  if (isLoading) return <AnalyticsSkeleton />;
  if (!data) return <ChartEmptyState label="Sem dados de clientes no período" />;

  const segmentData = Object.entries(data.segments || {}).map(([key, value]) => ({
    name: SEGMENT_LABELS[key] || key,
    value: value as number,
    fill: SEGMENT_COLORS[key] || 'hsl(var(--muted-foreground))',
  }));

  return (
    <div className="space-y-5">
      {/* Summary strip + export */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Total Clientes
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {data.totalCustomers?.toLocaleString('pt-BR') ?? '—'}
            </p>
          </div>
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5" />
              Frequência Média
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {data.avgOrderFrequency ?? '—'} pedidos
            </p>
          </div>
          <div className="flex items-center px-5 py-4">
            <button
              onClick={onExport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>
      </div>

      {/* New vs Returning Chart */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-foreground">Novos vs Recorrentes</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Captação e retenção de clientes no período</p>
        </div>
        {data.newVsReturning && data.newVsReturning.length > 0 ? (
          <>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.newVsReturning} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => {
                      const d = new Date(v + 'T00:00:00');
                      return `${d.getDate()}/${d.getMonth() + 1}`;
                    }}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelFormatter={(label) => {
                      const d = new Date(label + 'T00:00:00');
                      return d.toLocaleDateString('pt-BR');
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="monotone"
                    dataKey="new"
                    name="Novos"
                    stroke="hsl(var(--chart-4))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="returning"
                    name="Recorrentes"
                    stroke="hsl(var(--chart-1))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-4 mt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />
                Recorrentes
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-amber inline-block" />
                Novos
              </span>
            </div>
          </>
        ) : (
          <ChartEmptyState label="Dados de evolução de clientes indisponíveis" compact />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top Customers */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Top 10 Clientes</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Por valor total gasto</p>
          </div>
          {data.topCustomers && data.topCustomers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Pedidos
                    </th>
                    <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Total Gasto
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.topCustomers?.map((c: any, i: number) => (
                    <tr key={c.id || i} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3 px-5 font-medium text-foreground">{c.name}</td>
                      <td className="py-3 px-5 text-right text-muted-foreground tabular-nums">{c.orderCount}</td>
                      <td className="py-3 px-5 text-right font-semibold text-foreground tabular-nums">
                        {formatCurrency(c.totalSpent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-8 text-center text-sm text-muted-foreground">
              Nenhum cliente com pedidos no período.
            </div>
          )}
        </div>

        {/* RFM Segments Donut */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-foreground">Segmentos RFM</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Classificação por recência, frequência e valor</p>
          </div>
          {segmentData.length > 0 ? (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={segmentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {segmentData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
                {segmentData.map((seg) => (
                  <div
                    key={seg.name}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50"
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.fill }}
                    />
                    <div>
                      <p className="text-xs font-medium text-foreground">{seg.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{seg.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <ChartEmptyState label="Segmentação RFM indisponível" compact />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Delivery Tab ─────────────────────────────────────
function DeliveryTab({
  dateRange,
  onExport,
}: {
  dateRange: { from: string; to: string };
  onExport: () => void;
}) {
  const { data, isLoading } = useGetAnalyticsDeliveryQuery(dateRange);

  if (isLoading) return <AnalyticsSkeleton />;
  if (!data) return <ChartEmptyState label="Sem dados de entregas no período" />;

  return (
    <div className="space-y-5">
      {/* Summary strip + export */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              Tempo Médio de Entrega
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {data.avgDeliveryTime != null ? `${data.avgDeliveryTime} min` : '—'}
            </p>
          </div>
          <div className="flex items-center px-5 py-4">
            <button
              onClick={onExport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>
      </div>

      {/* Delivery Person Scoreboard */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Entregadores</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Desempenho individual no período</p>
        </div>
        {data.deliveryPersons && data.deliveryPersons.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Entregador
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Entregas
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tempo Médio
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Conclusão
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Comissão
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.deliveryPersons?.map((dp: any, i: number) => (
                  <tr key={dp.id || i} className="hover:bg-muted/40 transition-colors">
                    <td className="py-3 px-5 font-medium text-foreground">{dp.name}</td>
                    <td className="py-3 px-5 text-right text-foreground tabular-nums">{dp.deliveries}</td>
                    <td className="py-3 px-5 text-right text-muted-foreground tabular-nums">
                      {dp.avgTime != null ? `${dp.avgTime} min` : '—'}
                    </td>
                    <td className="py-3 px-5 text-right text-foreground tabular-nums">
                      {dp.completionRate != null ? `${dp.completionRate}%` : '—'}
                    </td>
                    <td className="py-3 px-5 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrency(dp.totalCommission ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Nenhuma entrega registrada no período. Atribua entregadores aos pedidos para ver o desempenho aqui.
          </div>
        )}
      </div>

      {/* Zone Performance */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Desempenho por Zona</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Entregas agrupadas por área geográfica</p>
        </div>
        {data.zoneStats && data.zoneStats.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Zona
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Entregas
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tempo Médio
                  </th>
                  <th className="text-right py-3 px-5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Receita
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.zoneStats?.map((z: any, i: number) => (
                  <tr key={i} className="hover:bg-muted/40 transition-colors">
                    <td className="py-3 px-5 font-medium text-foreground">{z.zone}</td>
                    <td className="py-3 px-5 text-right text-foreground tabular-nums">{z.deliveries}</td>
                    <td className="py-3 px-5 text-right text-muted-foreground tabular-nums">
                      {z.avgTime != null ? `${z.avgTime} min` : '—'}
                    </td>
                    <td className="py-3 px-5 text-right font-semibold text-foreground tabular-nums">
                      {formatCurrency(z.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Nenhuma zona de entrega cadastrada. Configure zonas de entrega nas configurações do restaurante.
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Shared Loading & Empty States ────────────────────
function AnalyticsSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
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
      {/* Chart skeleton */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
      {/* Two-column skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-48 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ChartEmptyStateProps {
  label: string;
  compact?: boolean;
}

function ChartEmptyState({ label, compact }: ChartEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 text-muted-foreground',
        compact ? 'h-48' : 'py-20',
      )}
    >
      <BarChart3 className={cn('opacity-25', compact ? 'w-8 h-8' : 'w-12 h-12')} />
      <p className="text-sm">{label}</p>
    </div>
  );
}

// ─── Label Maps ───────────────────────────────────────
const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  confirmed: 'Confirmado',
  preparing: 'Preparando',
  ready: 'Pronto',
  out_for_delivery: 'Em Entrega',
  delivered: 'Entregue',
  picked_up: 'Retirado',
  served: 'Servido',
  cancelled: 'Cancelado',
};

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Dinheiro',
  credit_card: 'Crédito',
  debit_card: 'Débito',
  pix: 'PIX',
};

