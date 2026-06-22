import { useState } from 'react';
import {
  Trophy,
  Truck,
  Clock,
  Star,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useGetDeliveryScoreboardQuery } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

// ── helpers ──────────────────────────────────────────────────────────────────

function rankMedal(index: number): string {
  return ['🥇', '🥈', '🥉'][index] ?? '';
}

function ScoreboardSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-64 rounded-xl" />
      </div>
      {/* metric strip */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex divide-x divide-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-1 p-5 space-y-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
      {/* table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <Skeleton className="h-5 w-40" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-border last:border-0">
            <Skeleton className="h-7 w-7 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-10 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── component ─────────────────────────────────────────────────────────────────

export default function DeliveryScoreboard() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(now.toISOString().split('T')[0]);

  const { data: scoreboard = [], isLoading } = useGetDeliveryScoreboardQuery({
    from: dateFrom,
    to: dateTo,
  });

  if (isLoading) return <ScoreboardSkeleton />;

  // ── aggregate stats from scoreboard ──────────────────────────────────────
  const totalDeliveries = scoreboard.reduce((sum: number, p: any) => sum + (p.totalDeliveries ?? 0), 0);
  const totalAssigned = scoreboard.reduce((sum: number, p: any) => sum + (p.totalAssigned ?? 0), 0);
  const avgTime =
    scoreboard.length > 0
      ? Math.round(
          scoreboard.reduce((sum: number, p: any) => sum + (p.avgDeliveryTime ?? 0), 0) /
            scoreboard.filter((p: any) => (p.avgDeliveryTime ?? 0) > 0).length || 1,
        )
      : 0;
  const totalCommission = scoreboard.reduce((sum: number, p: any) => sum + Number(p.totalCommission ?? 0), 0);
  const globalCompletion = totalAssigned > 0 ? Math.round((totalDeliveries / totalAssigned) * 100) : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <PageHeader
          title="Ranking de Entregadores"
          description="Performance dos entregadores no período selecionado"
        />
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl px-3 py-2">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            <label className="text-xs font-medium text-muted-foreground">De</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="text-xs border-0 bg-transparent text-foreground focus:outline-none focus:ring-0 p-0 ml-1"
            />
          </div>
          <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl px-3 py-2">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            <label className="text-xs font-medium text-muted-foreground">Até</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="text-xs border-0 bg-transparent text-foreground focus:outline-none focus:ring-0 p-0 ml-1"
            />
          </div>
        </div>
      </div>

      {scoreboard.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Truck className="w-6 h-6" />}
            title="Nenhum entregador com dados no período"
            description="Ajuste as datas ou cadastre entregadores para ver o ranking de performance aqui."
          />
        </div>
      ) : (
        <>
          {/* ── Metric strip ── */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
              {/* Total entregas */}
              <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                  <Truck className="w-3.5 h-3.5" />
                  Entregas
                </span>
                <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                  {totalDeliveries}
                  <span className="text-sm font-normal text-muted-foreground ml-1.5">
                    de {totalAssigned}
                  </span>
                </p>
              </div>

              {/* Taxa de conclusão */}
              <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Taxa de Conclusão
                </span>
                <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                  {globalCompletion}%
                </p>
              </div>

              {/* Tempo médio */}
              <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  Tempo Médio
                </span>
                <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                  {avgTime > 0 ? `${avgTime} min` : '—'}
                </p>
              </div>

              {/* Comissão total */}
              <div className="flex-1 px-5 py-4">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
                  <Star className="w-3.5 h-3.5" />
                  Comissão Total
                </span>
                <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                  {formatPrice(totalCommission)}
                </p>
              </div>
            </div>
          </div>

          {/* ── Scoreboard table ── */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-foreground">Classificação</h2>
              <span className="ml-auto text-xs text-muted-foreground">
                {scoreboard.length} entregador{scoreboard.length !== 1 ? 'es' : ''}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="w-12 px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Entregador
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Entregas
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Tempo Médio
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Conclusão
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Comissão
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Score
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {(scoreboard as any[]).map((person, index) => {
                    const isTop3 = index < 3;
                    const completionVariant =
                      person.completionRate >= 90
                        ? 'success'
                        : person.completionRate >= 70
                          ? 'warning'
                          : 'danger';

                    return (
                      <tr
                        key={person.id}
                        className={cn(
                          'hover:bg-muted/40 transition-colors duration-100',
                          isTop3 && 'bg-primary-50/60',
                        )}
                      >
                        {/* Rank */}
                        <td className="px-5 py-3.5">
                          <span
                            className={cn(
                              'inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold',
                              isTop3
                                ? 'bg-primary-100 text-primary-700'
                                : 'text-muted-foreground',
                            )}
                          >
                            {rankMedal(index) || index + 1}
                          </span>
                        </td>

                        {/* Entregador */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div>
                              <p className="font-medium text-foreground">{person.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {person.vehicle || 'Sem veículo'}
                                {!person.isActive && (
                                  <span className="ml-1 text-red-500">(Inativo)</span>
                                )}
                              </p>
                            </div>
                            {isTop3 && (
                              <Badge variant={index === 0 ? 'warning' : 'default'}>
                                {['Ouro', 'Prata', 'Bronze'][index]}
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* Entregas */}
                        <td className="px-4 py-3.5 text-center">
                          <span className="font-semibold text-foreground tabular-nums">
                            {person.totalDeliveries}
                          </span>
                          <span className="text-xs text-muted-foreground ml-1">
                            / {person.totalAssigned}
                          </span>
                        </td>

                        {/* Tempo médio */}
                        <td className="px-4 py-3.5 text-center">
                          <div className="inline-flex items-center gap-1 text-muted-foreground">
                            <Clock className="w-3.5 h-3.5" />
                            <span className="font-medium text-foreground tabular-nums">
                              {person.avgDeliveryTime > 0 ? `${person.avgDeliveryTime} min` : '—'}
                            </span>
                          </div>
                        </td>

                        {/* Taxa de conclusão */}
                        <td className="px-4 py-3.5 text-center">
                          <Badge variant={completionVariant}>
                            {person.completionRate}%
                          </Badge>
                        </td>

                        {/* Comissão */}
                        <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                          {formatPrice(person.totalCommission)}
                        </td>

                        {/* Score */}
                        <td className="px-4 py-3.5 text-center">
                          <div className="inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 text-amber-500" />
                            <span className="font-bold text-foreground tabular-nums">
                              {person.score}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-5 py-2.5 border-t border-border/60 bg-muted/20">
              <span className="text-xs text-muted-foreground">
                Score calculado com base em entregas, tempo médio e taxa de conclusão
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
