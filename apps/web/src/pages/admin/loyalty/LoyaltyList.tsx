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

const REWARD_TYPE_LABELS: Record<string, string> = {
  discountPercent: 'Desconto %',
  discountFixed: 'Desconto Fixo',
  freeProduct: 'Produto Gratis',
};

const REWARD_TYPE_VARIANTS: Record<string, 'info' | 'success' | 'warning'> = {
  discountPercent: 'info',
  discountFixed: 'success',
  freeProduct: 'warning',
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
      notify.success('Recompensa excluida com sucesso!');
    } catch {
      notify.error('Erro ao excluir recompensa. Tente novamente.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleToggleActive = async (reward: any) => {
    await updateLoyaltyReward({
      id: reward.id,
      data: { isActive: !reward.isActive },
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
    if (reward.rewardType === 'discountPercent') return `${reward.rewardValue}%`;
    if (reward.rewardType === 'discountFixed') return `R$ ${Number(reward.rewardValue).toFixed(2)}`;
    return 'Produto';
  };

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Fidelidade</h1>
        <Link to="/admin/loyalty/new">
          <Button>
            <Plus className="w-4 h-4" />
            Nova Recompensa
          </Button>
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Recompensas</p>
          <p className="text-2xl font-bold text-foreground mt-1">{rewards.length}</p>
          <p className="text-xs text-muted-foreground">{rewards.filter((r: any) => r.isActive).length} ativas</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Total Resgates</p>
          <p className="text-2xl font-bold text-foreground mt-1">{redemptions.length}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Pendentes</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {redemptions.filter((r: any) => r.status === 'pending').length}
          </p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Pontos Resgatados</p>
          <p className="text-2xl font-bold text-foreground mt-1">
            {redemptions.reduce((sum: number, r: any) => sum + (r.pointsSpent || 0), 0).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        <Tabs
          tabs={TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
          className="px-4 pt-2"
        />

        {activeTab === 'rewards' && (
          <>
            {rewards.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={<Heart className="w-12 h-12" />}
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
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Ativa</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Nome</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pontos</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tipo</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Valor</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Regras</th>
                      <th className="text-right px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rewards.map((reward: any) => (
                      <tr key={reward.id} className={`hover:bg-muted/50 transition-colors ${!reward.isActive ? 'opacity-50' : ''}`}>
                        <td className="px-6 py-4">
                          <Toggle
                            checked={reward.isActive}
                            onChange={() => handleToggleActive(reward)}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-pink-50 dark:bg-pink-900/30 flex items-center justify-center">
                              <Heart className="w-5 h-5 text-pink-500" />
                            </div>
                            <div>
                              <span className="font-medium text-foreground">{reward.name}</span>
                              {reward.description && (
                                <p className="text-xs text-muted-foreground mt-0.5">{reward.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-foreground">
                          {reward.pointsRequired}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={REWARD_TYPE_VARIANTS[reward.rewardType] ?? 'default'}>
                            {REWARD_TYPE_LABELS[reward.rewardType] ?? reward.rewardType}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-foreground">
                          {formatRewardValue(reward)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Intervalo: {reward.cooldownHours || 0}h
                            </div>
                            <div>
                              Limite: {reward.maxRedemptionsPerCustomer > 0 ? `${reward.maxRedemptionsPerCustomer}x` : 'Ilimitado'}
                            </div>
                            <div>Validade: {reward.expirationHours || 72}h</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/admin/loyalty/${reward.id}/edit`}
                              className="p-2 rounded-lg text-muted-foreground hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => setDeleteTarget({ id: reward.id, name: reward.name })}
                              className="p-2 rounded-lg text-muted-foreground hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === 'history' && (
          <>
            {loadingRedemptions ? (
              <div className="p-6">
                <ListPageSkeleton rows={3} />
              </div>
            ) : redemptions.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={<History className="w-12 h-12" />}
                  title="Nenhum resgate realizado"
                  description="Quando os clientes resgatarem recompensas, o histórico aparecerá aqui."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cliente</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recompensa</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pontos</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cupom</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Data</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Expira</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {redemptions.map((r: any) => {
                      const statusInfo = STATUS_LABELS[r.status] || STATUS_LABELS.pending;
                      return (
                        <tr key={r.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-muted-foreground" />
                              <span className="text-sm font-medium text-foreground">
                                {r.customer?.name || 'Cliente'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Gift className="w-4 h-4 text-pink-500" />
                              <span className="text-sm text-foreground">
                                {r.reward?.name || 'Recompensa removida'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-foreground">
                            {r.pointsSpent}
                          </td>
                          <td className="px-6 py-4">
                            <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-foreground">
                              {r.couponCode}
                            </code>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={statusInfo.variant}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-sm text-muted-foreground">
                            {formatDate(r.createdAt)}
                          </td>
                          <td className="px-6 py-4 text-sm text-muted-foreground">
                            {r.expiresAt ? formatDate(r.expiresAt) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Recompensa"
        message={`Tem certeza que deseja excluir a recompensa "${deleteTarget?.name}"? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
