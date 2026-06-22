import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  Clock,
  Calendar,
  Tag,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { useGetSalesInsightsQuery } from '@/api/adminApi';
import type { BestDay, BestHour, DemandForecastItem, PromotionSuggestion } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

const confidenceConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
  high: { label: 'Alta', variant: 'success' },
  medium: { label: 'Média', variant: 'warning' },
  low: { label: 'Baixa', variant: 'danger' },
};

const tooltipStyle = {
  borderRadius: '10px',
  border: '1px solid hsl(var(--border))',
  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)',
  backgroundColor: 'hsl(var(--card))',
  color: 'hsl(var(--foreground))',
  fontSize: '12px',
};

function SalesAISkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-40 rounded-xl" />
      </div>
      <div className="rounded-2xl border border-border bg-card p-5">
        <Skeleton className="h-5 w-32 mb-4" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-4/5" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children, className }: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-2xl border border-border bg-card p-5', className)}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <h2 className="font-semibold text-foreground text-sm">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function BestDaysSection({ bestDays }: { bestDays: BestDay[] }) {
  if (bestDays.length === 0) return (
    <p className="text-sm text-muted-foreground">Sem dados suficientes para melhores dias.</p>
  );

  return (
    <div className="space-y-3">
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={bestDays} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} domain={[0, 100]} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} pts`, 'Score']} />
          <Bar dataKey="score" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
      <ul className="space-y-1.5">
        {bestDays.slice(0, 3).map((d) => (
          <li key={d.day} className="flex items-start gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span className="text-muted-foreground"><span className="font-medium text-foreground">{d.label}:</span> {d.reason}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BestHoursSection({ bestHours }: { bestHours: BestHour[] }) {
  if (bestHours.length === 0) return (
    <p className="text-sm text-muted-foreground">Sem dados suficientes para melhores horários.</p>
  );

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={bestHours} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={32} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} pts`, 'Score']} />
        <Bar dataKey="score" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} maxBarSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DemandForecastSection({ demandForecast }: { demandForecast: DemandForecastItem[] }) {
  if (demandForecast.length === 0) return (
    <p className="text-sm text-muted-foreground">Sem previsão de demanda disponível.</p>
  );

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={demandForecast} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="gradOrders" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => [name === 'expectedRevenue' ? formatPrice(v) : v, name === 'expectedRevenue' ? 'Receita' : 'Pedidos']} />
          <Legend formatter={(v) => v === 'expectedOrders' ? 'Pedidos' : 'Receita'} wrapperStyle={{ fontSize: '11px' }} />
          <Area type="monotone" dataKey="expectedOrders" stroke="hsl(var(--primary))" fill="url(#gradOrders)" strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-2">
        {demandForecast.map((f) => {
          const conf = confidenceConfig[f.confidence] ?? confidenceConfig.medium;
          return (
            <div key={f.date} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/40 text-xs">
              <span className="font-medium text-foreground">{f.label}</span>
              <span className="text-muted-foreground">{f.expectedOrders} ped.</span>
              <Badge variant={conf.variant}>{conf.label}</Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PromotionCard({ suggestion }: { suggestion: PromotionSuggestion }) {
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-semibold text-sm text-foreground leading-tight">{suggestion.title}</h3>
        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
          <Tag className="w-3 h-3" />
          {suggestion.suggestedDiscount}
        </span>
      </div>
      <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{suggestion.description}</p>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="w-3.5 h-3.5" />
        <span>{suggestion.targetWindow}</span>
      </div>
      <p className="text-xs text-muted-foreground mt-2 italic">{suggestion.rationale}</p>
    </div>
  );
}

export default function SalesAI() {
  const { data, isLoading, isError, error, refetch, isFetching } = useGetSalesInsightsQuery();

  const errorMessage = (() => {
    if (!isError) return '';
    const err = error as any;
    return err?.data?.message || err?.message || 'Erro ao carregar insights de IA.';
  })();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 text-muted-foreground text-sm animate-pulse">
          <Sparkles className="w-4 h-4 text-primary" />
          Analisando seu histórico com IA…
        </div>
        <SalesAISkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="IA de Vendas"
        description="Insights gerados por inteligência artificial a partir do seu histórico de pedidos."
        actions={
          <div className="flex items-center gap-3">
            <span className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2.5 py-1.5 rounded-lg border border-border">
              <Sparkles className="w-3 h-3 text-primary" />
              Powered by DeepSeek
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              loading={isFetching}
            >
              <RefreshCw className={cn('w-4 h-4 mr-1.5', isFetching && 'animate-spin')} />
              Atualizar análise
            </Button>
          </div>
        }
      />

      {isError && (
        <ErrorAlert message={errorMessage} />
      )}

      {!isError && !data && (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title="Sem insights disponíveis"
          description="Faça alguns pedidos para que a IA possa analisar seu histórico e gerar sugestões."
        />
      )}

      {data && (
        <>
          {/* Summary callout */}
          {data.summary && (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 flex gap-4">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Insight Principal</p>
                <p className="text-sm text-foreground leading-relaxed">{data.summary}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Gerado em {new Date(data.generatedAt).toLocaleString('pt-BR')}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SectionCard title="Melhores Dias" icon={Calendar}>
              <BestDaysSection bestDays={data.bestDays ?? []} />
            </SectionCard>

            <SectionCard title="Melhores Horários" icon={Clock}>
              <BestHoursSection bestHours={data.bestHours ?? []} />
            </SectionCard>

            <SectionCard title="Previsão de Demanda" icon={TrendingUp} className="lg:col-span-2">
              <DemandForecastSection demandForecast={data.demandForecast ?? []} />
            </SectionCard>
          </div>

          {/* Promotion suggestions */}
          {(data.promotionSuggestions ?? []).length > 0 && (
            <SectionCard title="Sugestões de Promoção" icon={Tag}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(data.promotionSuggestions ?? []).map((s, i) => (
                  <PromotionCard key={i} suggestion={s} />
                ))}
              </div>
            </SectionCard>
          )}

          {(data.promotionSuggestions ?? []).length === 0 && (
            <div className="rounded-2xl border border-border bg-card p-8 flex flex-col items-center gap-3 text-center">
              <AlertTriangle className="w-8 h-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Sem sugestões de promoção no momento. Volte após mais pedidos.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
