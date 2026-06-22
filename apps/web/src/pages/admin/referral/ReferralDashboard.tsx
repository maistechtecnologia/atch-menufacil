import { Users, UserPlus, TrendingUp, Gift, ArrowUp } from 'lucide-react';
import { useGetReferralStatsQuery } from '@/api/adminApi';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

// ── loading skeleton ──────────────────────────────────────────────────────────

function ReferralSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-52" />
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
          <Skeleton className="h-5 w-36" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-border last:border-0">
            <Skeleton className="h-5 w-5 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── component ─────────────────────────────────────────────────────────────────

export default function ReferralDashboard() {
  const { data: stats, isLoading } = useGetReferralStatsQuery();

  if (isLoading) return <ReferralSkeleton />;

  const totalReferrals = stats?.totalReferrals ?? 0;
  const successfulReferrals = stats?.successfulReferrals ?? 0;
  const conversionRate = stats?.conversionRate ?? 0;
  const totalPointsAwarded = stats?.totalPointsAwarded ?? 0;
  const pending = totalReferrals - successfulReferrals;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Header ── */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Programa de Indicação</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Acompanhe as indicações dos clientes</p>
      </div>

      {/* ── Metric strip ── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:divide-x sm:divide-border">
          {/* Total de indicações */}
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
              <Users className="w-3.5 h-3.5" />
              Total de Indicações
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {totalReferrals}
            </p>
            {pending > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {pending} pendente{pending !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          {/* Convertidas */}
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
              <UserPlus className="w-3.5 h-3.5" />
              Convertidas
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {successfulReferrals}
            </p>
          </div>

          {/* Taxa de conversão */}
          <div className="flex-1 px-5 py-4 border-b border-border sm:border-b-0">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Taxa de Conversão
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {conversionRate}%
            </p>
            {conversionRate > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold rounded-full px-1.5 py-0.5 bg-primary-100 text-primary-700 mt-0.5">
                <ArrowUp className="w-3 h-3" />
                ativo
              </span>
            )}
          </div>

          {/* Pontos concedidos */}
          <div className="flex-1 px-5 py-4">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-0.5">
              <Gift className="w-3.5 h-3.5" />
              Pontos Concedidos
            </span>
            <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
              {totalPointsAwarded.toLocaleString('pt-BR')}
            </p>
          </div>
        </div>
      </div>

      {/* ── Top Indicadores table ── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
          <Gift className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-foreground">Top Indicadores</h2>
          {stats?.topReferrers && stats.topReferrers.length > 0 && (
            <span className="ml-auto text-xs text-muted-foreground">
              {stats.topReferrers.length} cliente{stats.topReferrers.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {stats?.topReferrers && stats.topReferrers.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="w-12 px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Telefone
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Indicações
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Pontos
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {stats.topReferrers.map((referrer: any, idx: number) => (
                    <tr
                      key={referrer.referrerId}
                      className="hover:bg-muted/40 transition-colors duration-100"
                    >
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            idx < 3
                              ? 'inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-[10px] font-bold'
                              : 'inline-flex items-center justify-center w-6 h-6 text-muted-foreground text-xs'
                          }
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {referrer.name || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {referrer.phone || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                        {referrer.count}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-primary tabular-nums">
                        {(referrer.totalPoints || 0).toLocaleString('pt-BR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-2.5 border-t border-border/60 bg-muted/20">
              <span className="text-xs text-muted-foreground">
                Pontos acumulados por indicações convertidas em clientes pagantes
              </span>
            </div>
          </>
        ) : (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="Nenhuma indicação ainda"
            description="Quando seus clientes indicarem amigos e eles fizerem o primeiro pedido, os dados aparecerão aqui."
          />
        )}
      </div>
    </div>
  );
}
