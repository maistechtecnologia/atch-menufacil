import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Heart, Pencil, History, Clock, User, Gift } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import {
  useGetLoyaltyRewardsQuery,
  useDeleteLoyaltyRewardMutation,
  useUpdateLoyaltyRewardMutation,
  useGetLoyaltyRedemptionsQuery,
} from '@/api/adminApi';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Toggle } from '@/components/ui/Toggle';
import { Tabs } from '@/components/ui/Tabs';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/utils/cn';

const REWARD_TYPE_LABELS: Record<string, string> = {
  discountPercent: 'Desconto %',
  discount_percent: 'Desconto %',
  discountFixed: 'Desconto Fixo',
  discount_fixed: 'Desconto Fixo',
  freeProduct: 'Produto Grátis',
  free_product: 'Produto Grátis',
};

const REWARD_TYPE_VARIANTS: Record<string, 'info' | 'success' | 'warning'> = {
  discountPercent: 'info',
  discount_percent: 'info',
  discountFixed: 'success',
  discount_fixed: 'success',
  freeProduct: 'warning',
  free_product: 'warning',
};

const STATUS_LABELS: Record<string, { label: string; variant: 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Pendente', variant: 'warning' },
  used: { label: 'Usado', variant: 'success' },
  expired: { label: 'Expirado', variant: 'danger' },
};

const TABS = [
  { key: 'rewards', label: 'Recompensas' },
  { key: 'history', label: 'Histórico de Resgates' },
];

export default function LoyaltyList() {
  const [activeTab, setActiveTab] = useState('rewards');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const notify = useNotify();
  const { data: rewards = [], isLoading } = useGetLoyaltyRewardsQuery();
  const { data: redemptions = [], isLoading: loadingRedemptions } = useGetLoyaltyRedemptionsQuery();
  const [deleteLoyaltyReward, { isLoading: isDeleting }] = useDeleteLoyaltyRewardMutation();
  const [updateLoyaltyReward] = useUpdateLoyaltyRewardMutation();

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteLoyaltyReward(deleteTarget.id).unwrap();
      notify.success('Recompensa excluída com sucesso!');
    } catch {
      notify.error('Erro ao excluir recompensa. Tente novamente.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleToggleActive = async (reward: any) => {
    await updateLoyaltyReward({
      id: reward.id,
      data: { isActive: !reward.active },
    });
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRewardValue = (reward: any) => {
    const t = reward.rewardType;
    if (t === 'discountPercent' || t === 'discount_percent') return `${reward.rewardValue}%`;
    if (t === 'discountFixed' || t === 'discount_fixed') return `R$ ${Number(reward.rewardValue).toFixed(2)}`;
    return 'Produto';
  };

  const activeCount = rewards.filter((r: any) => r.active).length;
  const pendingCount = redemptions.filter((r: any) => r.status === 'pending').length;
  const totalPoints = redemptions.reduce((sum: number, r: any) => sum + (r.pointsSpent || 0), 0);

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Fidelidade"
        description={
          rewards.length > 0
            ? `${rewards.length} recompensa${rewards.length !== 1 ? 's' : ''} cadastrada${rewards.length !== 1 ? 's' : ''} · ${activeCount} ativa${activeCount !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Link to="/admin/loyalty/new">
            <Button>
              <Plus className="w-4 h-4" />
              Nova Recompensa
            </Button>
          </Link>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card shadow-sm p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recompensas</p>
          <p className="text-2xl font-bold text-foreground mt-1.5">{rewards.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{activeCount} ativa{activeCount !== 1 ? 's' : ''}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card shadow-sm p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Resgates</p>
          <p className="text-2xl font-bold text-foreground mt-1.5">{redemptions.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">histórico completo</p>
        </div>
        <div className="rounded-2xl border border-border bg-card shadow-sm p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pendentes</p>
          <p className="text-2xl font-bold text-amber-600 mt-1.5">{pendingCount}</p>
          <p className="text-xs text-muted-foreground mt-0.5">aguardando uso</p>
        </div>
        <div className="rounded-2xl border border-border bg-card shadow-sm p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pontos Resgatados</p>
          <p className="text-2xl font-bold text-foreground mt-1.5">{totalPoints.toLocaleString('pt-BR')}</p>
          <p className="text-xs text-muted-foreground mt-0.5">total acumulado</p>
        </div>
      </div>

      {/* Main table card */}
      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <Tabs
          tabs={TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
          className="px-4 pt-2"
        />

        {/* Rewards tab */}
        {activeTab === 'rewards' && (
          <>
            {rewards.length === 0 ? (
              <EmptyState
                icon={<Heart className="w-6 h-6" />}
                title="Nenhuma recompensa cadastrada"
                description="Crie sua primeira recompensa para o programa de fidelidade."
                action={
                  <Link to="/admin/loyalty/new">
                    <Button>
                      <Plus className="w-4 h-4" />
                      Nova Recompensa
                    </Button>
                  </Link>
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-16">
                          Ativa
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Recompensa
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Pontos
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Tipo
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Valor
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Regras
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {rewards.map((reward: any) => (
                        <tr
                          key={reward.id}
                          className={cn(
                            'group hover:bg-muted/40 transition-colors duration-100',
                            !reward.active && 'opacity-60',
                          )}
                        >
                          <td className="px-4 py-3.5">
                            <Toggle
                              checked={reward.active}
                              onChange={() => handleToggleActive(reward)}
                            />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 ring-1 ring-primary/20">
                                <Heart className="w-4 h-4 text-primary" />
                              </div>
                              <div>
                                <span className="font-medium text-foreground leading-snug">{reward.name}</span>
                                {reward.description && (
                                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{reward.description}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-foreground tabular-nums">
                            {reward.pointsRequired}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge variant={REWARD_TYPE_VARIANTS[reward.rewardType] ?? 'default'}>
                              {REWARD_TYPE_LABELS[reward.rewardType] ?? reward.rewardType}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-foreground tabular-nums">
                            {formatRewardValue(reward)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="space-y-0.5 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-3 h-3" />
                                Intervalo: {reward.cooldownHours || 0}h
                              </div>
                              <div>
                                Limite: {reward.maxRedemptionsPerCustomer > 0 ? `${reward.maxRedemptionsPerCustomer}x` : 'Ilimitado'}
                              </div>
                              <div>Validade: {reward.expirationHours || 72}h</div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                              <Link to={`/admin/loyalty/${reward.id}/edit`}>
                                <button
                                  className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                                  title="Editar"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              </Link>
                              <button
                                onClick={() => setDeleteTarget({ id: reward.id, name: reward.name })}
                                className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                                title="Excluir"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
                  <span className="text-xs text-muted-foreground">
                    {rewards.length} recompensa{rewards.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </>
            )}
          </>
        )}

        {/* History tab */}
        {activeTab === 'history' && (
          <>
            {loadingRedemptions ? (
              <div className="p-6">
                <ListPageSkeleton rows={3} />
              </div>
            ) : redemptions.length === 0 ? (
              <EmptyState
                icon={<History className="w-6 h-6" />}
                title="Nenhum resgate realizado"
                description="Quando os clientes resgatarem recompensas, o histórico aparecerá aqui."
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Cliente
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Recompensa
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Pontos
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Cupom
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Status
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Data
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Expira
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {redemptions.map((r: any) => {
                        const statusInfo = STATUS_LABELS[r.status] || STATUS_LABELS.pending;
                        return (
                          <tr key={r.id} className="hover:bg-muted/40 transition-colors duration-100">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                                </div>
                                <span className="font-medium text-foreground">
                                  {r.customerId ? r.customerId.slice(0, 8) + '…' : 'Cliente'}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <Gift className="w-4 h-4 text-primary shrink-0" />
                                <span className="text-foreground">
                                  {r.rewardId ? r.rewardId.slice(0, 8) + '…' : 'Recompensa removida'}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-medium text-foreground tabular-nums">
                              {r.pointsSpent}
                            </td>
                            <td className="px-4 py-3.5">
                              {r.couponCode ? (
                                <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-foreground">
                                  {r.couponCode}
                                </code>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge variant={statusInfo.variant}>
                                {statusInfo.label}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5 text-muted-foreground tabular-nums">
                              {formatDate(r.createdAt)}
                            </td>
                            <td className="px-4 py-3.5 text-muted-foreground tabular-nums">
                              {r.expiresAt ? formatDate(r.expiresAt) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
                  <span className="text-xs text-muted-foreground">
                    {redemptions.length} resgate{redemptions.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Recompensa"
        message={`Tem certeza que deseja excluir a recompensa "${deleteTarget?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
