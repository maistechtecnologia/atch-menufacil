import { useState } from 'react';
import {
  Crown,
  Heart,
  Sprout,
  AlertTriangle,
  UserX,
  X,
  Phone,
  Mail,
  Users,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useGetCustomerSegmentsQuery } from '@/api/adminApi';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

// ── types ─────────────────────────────────────────────────────────────────────

type SegmentType = 'champions' | 'loyal' | 'promising' | 'atRisk' | 'lost';

const SEGMENT_CONFIG: Record<SegmentType, {
  label: string;
  description: string;
  icon: typeof Crown;
  // Tailwind token classes — no hardcoded hex, no orange
  pillBg: string;
  pillText: string;
  barColor: string;
  activeBorder: string;
  activeBg: string;
}> = {
  champions: {
    label: 'Campeões',
    description: 'Compram frequentemente, valor alto',
    icon: Crown,
    pillBg: 'bg-amber-500/15',
    pillText: 'text-amber-700',
    barColor: 'bg-amber-500',
    activeBorder: 'border-amber-300',
    activeBg: 'bg-amber-50/80',
  },
  loyal: {
    label: 'Leais',
    description: 'Clientes regulares e recorrentes',
    icon: Heart,
    pillBg: 'bg-primary-100',
    pillText: 'text-primary-700',
    barColor: 'bg-primary',
    activeBorder: 'border-primary-300',
    activeBg: 'bg-primary-50/80',
  },
  promising: {
    label: 'Promissores',
    description: 'Novos e com boa frequência',
    icon: Sprout,
    pillBg: 'bg-emerald-500/15',
    pillText: 'text-emerald-700',
    barColor: 'bg-emerald-500',
    activeBorder: 'border-emerald-300',
    activeBg: 'bg-emerald-50/80',
  },
  atRisk: {
    label: 'Em Risco',
    description: 'Diminuíram compras recentemente',
    icon: AlertTriangle,
    pillBg: 'bg-amber-500/15',
    pillText: 'text-amber-700',
    barColor: 'bg-amber-400',
    activeBorder: 'border-amber-300',
    activeBg: 'bg-amber-50/80',
  },
  lost: {
    label: 'Perdidos',
    description: 'Sem compras há 60+ dias',
    icon: UserX,
    pillBg: 'bg-red-500/15',
    pillText: 'text-red-700',
    barColor: 'bg-red-500',
    activeBorder: 'border-red-300',
    activeBg: 'bg-red-50/60',
  },
};

// ── skeleton ──────────────────────────────────────────────────────────────────

function SegmentsSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      {/* segment pills */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <Skeleton className="h-9 w-9 rounded-xl" />
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      {/* distribution bar */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <Skeleton className="h-4 w-40" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-3.5 w-24 shrink-0" />
            <div className="flex-1 bg-muted rounded-full h-5 overflow-hidden">
              <Skeleton className="h-full rounded-full" style={{ width: `${60 - i * 10}%` }} />
            </div>
            <Skeleton className="h-3.5 w-20 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── component ─────────────────────────────────────────────────────────────────

export default function CustomerSegments() {
  const [selectedSegment, setSelectedSegment] = useState<SegmentType | null>(null);
  const { data, isLoading } = useGetCustomerSegmentsQuery();

  if (isLoading) return <SegmentsSkeleton />;

  const segments = data?.segments;
  const totalCustomers = data?.totalCustomers || 0;

  const segmentKeys: SegmentType[] = ['champions', 'loyal', 'promising', 'atRisk', 'lost'];

  const chartData = segmentKeys.map((key) => ({
    key,
    count: segments?.[key]?.count || 0,
    config: SEGMENT_CONFIG[key],
  }));
  const maxCount = Math.max(...chartData.map((d) => d.count), 1);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Segmentação de Clientes"
        description={`Análise RFM — ${totalCustomers} cliente${totalCustomers !== 1 ? 's' : ''} no total`}
        backTo="/admin/customers"
      />

      {/* ── Segment selector pills ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {segmentKeys.map((key) => {
          const config = SEGMENT_CONFIG[key];
          const count = segments?.[key]?.count || 0;
          const Icon = config.icon;
          const isSelected = selectedSegment === key;
          const percentage = totalCustomers > 0 ? Math.round((count / totalCustomers) * 100) : 0;

          return (
            <button
              key={key}
              onClick={() => setSelectedSegment(isSelected ? null : key)}
              className={cn(
                'p-4 rounded-2xl border-2 text-left transition-all duration-200 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                isSelected
                  ? `${config.activeBg} ${config.activeBorder}`
                  : 'bg-card border-border hover:border-border/80 hover:shadow-md',
              )}
            >
              <div className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center mb-3',
                config.pillBg,
              )}>
                <Icon className={cn('w-4.5 h-4.5', config.pillText)} />
              </div>
              <p className="text-2xl font-bold tracking-tight text-foreground">{count}</p>
              <p className={cn('text-sm font-semibold mt-0.5', config.pillText)}>
                {config.label}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {count > 0 ? `${percentage}% do total` : config.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* ── Distribution bar chart ── */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">Distribuição de Segmentos</h2>
        <p className="text-xs text-muted-foreground mb-4">
          {totalCustomers} cliente{totalCustomers !== 1 ? 's' : ''} classificado{totalCustomers !== 1 ? 's' : ''}
        </p>
        <div className="space-y-3">
          {chartData.map(({ key, count, config }) => {
            const percentage = totalCustomers > 0
              ? Math.round((count / totalCustomers) * 100)
              : 0;
            const barWidth = Math.max((count / maxCount) * 100, count > 0 ? 3 : 0);

            return (
              <div key={key} className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground w-28 shrink-0 font-medium">
                  {config.label}
                </span>
                <div
                  className="flex-1 bg-muted rounded-full h-5 overflow-hidden cursor-pointer"
                  onClick={() => setSelectedSegment(selectedSegment === key ? null : key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setSelectedSegment(selectedSegment === key ? null : key);
                    }
                  }}
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      config.barColor,
                      selectedSegment === key ? 'opacity-100' : 'opacity-70',
                    )}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-foreground w-24 text-right tabular-nums shrink-0">
                  {count} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Customer list for selected segment ── */}
      {selectedSegment && segments?.[selectedSegment] && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          {/* panel header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'w-2.5 h-2.5 rounded-full flex-shrink-0',
                  SEGMENT_CONFIG[selectedSegment].barColor,
                )}
              />
              <h3 className="text-sm font-semibold text-foreground">
                {SEGMENT_CONFIG[selectedSegment].label}
              </h3>
              <span className="text-xs text-muted-foreground">
                — {segments[selectedSegment].count} cliente{segments[selectedSegment].count !== 1 ? 's' : ''}
              </span>
            </div>
            <button
              onClick={() => setSelectedSegment(null)}
              className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {segments[selectedSegment].customers?.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="Nenhum cliente neste segmento"
              description="Os clientes são classificados automaticamente com base em frequência, recência e valor."
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Cliente
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Contato
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Último Pedido
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Pedidos (90d)
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Gasto (90d)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {segments[selectedSegment].customers.map((customer: any) => (
                      <tr key={customer.id} className="hover:bg-muted/40 transition-colors duration-100">
                        <td className="px-5 py-3.5">
                          <span className="font-medium text-foreground">{customer.name}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {customer.phone}
                            </span>
                            {customer.email && (
                              <span className="text-xs text-muted-foreground/70 flex items-center gap-1">
                                <Mail className="w-3 h-3" />
                                {customer.email}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center text-muted-foreground">
                          {customer.recencyDays === 999
                            ? 'Nunca'
                            : `${customer.recencyDays}d atrás`}
                        </td>
                        <td className="px-4 py-3.5 text-center font-semibold text-foreground tabular-nums">
                          {customer.frequency}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                          {formatPrice(customer.monetary)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="lg:hidden divide-y divide-border/60">
                {segments[selectedSegment].customers.map((customer: any) => (
                  <div key={customer.id} className="px-4 py-3.5">
                    <div className="flex items-start justify-between mb-1.5">
                      <p className="text-sm font-medium text-foreground">{customer.name}</p>
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {formatPrice(customer.monetary)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {customer.phone}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>
                        Recência:{' '}
                        <span className="font-medium text-foreground">
                          {customer.recencyDays === 999 ? 'N/A' : `${customer.recencyDays}d`}
                        </span>
                      </span>
                      <span>
                        Freq:{' '}
                        <span className="font-medium text-foreground">{customer.frequency}</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="px-5 py-2.5 border-t border-border/60 bg-muted/20">
                <span className="text-xs text-muted-foreground">
                  {segments[selectedSegment].customers.length} cliente{segments[selectedSegment].customers.length !== 1 ? 's' : ''} no segmento {SEGMENT_CONFIG[selectedSegment].label.toLowerCase()}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
