import { useState } from 'react';
import {
  Crown,
  Medal,
  Award,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Star,
  AlertTriangle,
  Users,
  Gift,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import {
  useGetLoyaltyTiersQuery,
  useCreateLoyaltyTierMutation,
  useUpdateLoyaltyTierMutation,
  useDeleteLoyaltyTierMutation,
  useSeedLoyaltyTiersMutation,
  useGetLoyaltyInsightsQuery,
} from '@/api/adminApi';
import type { TierSuggestion, AtRiskCustomer, PersonalizedOffer } from '@/api/adminApi';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/utils/cn';

const ICON_MAP: Record<string, typeof Crown> = {
  crown: Crown,
  medal: Medal,
  award: Award,
  star: Star,
  sparkles: Sparkles,
};

const ICON_OPTIONS = [
  { value: 'medal', label: 'Medalha' },
  { value: 'award', label: 'Troféu' },
  { value: 'crown', label: 'Coroa' },
  { value: 'star', label: 'Estrela' },
  { value: 'sparkles', label: 'Brilho' },
];

const COLOR_OPTIONS = [
  { value: '#CD7F32', label: 'Bronze' },
  { value: '#C0C0C0', label: 'Prata' },
  { value: '#FFD700', label: 'Ouro' },
  { value: '#B9F2FF', label: 'Diamante' },
  { value: '#E5E4E2', label: 'Platina' },
  { value: '#4F46E5', label: 'Índigo' },
  { value: '#16A34A', label: 'Verde' },
];

interface TierForm {
  name: string;
  minPoints: number;
  multiplier: number;
  benefits: string[];
  icon: string;
  color: string;
  sortOrder: number;
}

const defaultForm: TierForm = {
  name: '',
  minPoints: 0,
  multiplier: 1.0,
  benefits: [],
  icon: 'medal',
  color: '#CD7F32',
  sortOrder: 0,
};

// ── LoyaltyAISection ──────────────────────────────────────────────────────────
// PRESERVED INTACT — do not modify logic or placement
function LoyaltyAISection() {
  const { data, isLoading, isError, error, refetch, isFetching } = useGetLoyaltyInsightsQuery();

  const errorMessage = (() => {
    if (!isError) return '';
    const err = error as any;
    return err?.data?.message || err?.message || 'Erro ao carregar IA do Clube.';
  })();

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">IA do Clube</h2>
            <p className="text-xs text-muted-foreground">Sugestões inteligentes para o programa de fidelidade</p>
          </div>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-border disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', isFetching && 'animate-spin')} />
          Atualizar
        </button>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
            <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
            Analisando seu histórico com IA…
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            ))}
          </div>
        </div>
      )}

      {isError && <ErrorAlert message={errorMessage} className="mb-4" />}

      {!isLoading && !isError && !data && (
        <div className="rounded-2xl border border-border bg-card p-8 flex flex-col items-center gap-3 text-center">
          <Sparkles className="w-8 h-8 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">Sem insights de IA disponíveis. Acumule mais dados de fidelidade.</p>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Summary */}
          {data.summary && (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex gap-3">
              <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-sm text-foreground leading-relaxed">{data.summary}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Tier Suggestions */}
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Tiers Sugeridos</h3>
              </div>
              {data.tierSuggestions.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhuma sugestão no momento.</p>
              ) : (
                <ul className="space-y-3">
                  {data.tierSuggestions.map((t: TierSuggestion, i: number) => (
                    <li key={i} className="border border-border rounded-xl p-3 bg-muted/30">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-foreground">{t.name}</span>
                        <span className="text-xs text-muted-foreground">{t.minPoints} pts</span>
                      </div>
                      {t.benefits.length > 0 && (
                        <ul className="space-y-0.5 mb-2">
                          {t.benefits.map((b, j) => (
                            <li key={j} className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <span className="w-1 h-1 rounded-full bg-primary shrink-0" />
                              {b}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="text-xs text-muted-foreground italic">{t.rationale}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* At-Risk Customers */}
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Clientes em Risco</h3>
              </div>
              {data.atRiskCustomers.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum cliente em risco identificado.</p>
              ) : (
                <ul className="space-y-2">
                  {data.atRiskCustomers.map((c: AtRiskCustomer) => (
                    <li key={c.customerId} className="border border-border rounded-xl p-3 bg-muted/30">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-foreground truncate mr-2">{c.name}</span>
                        <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                          {c.lastOrderDays}d
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-xs text-muted-foreground">{c.suggestedAction}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Personalized Offers */}
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Gift className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Ofertas Personalizadas</h3>
              </div>
              {data.personalizedOffers.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhuma oferta sugerida no momento.</p>
              ) : (
                <ul className="space-y-3">
                  {data.personalizedOffers.map((o: PersonalizedOffer, i: number) => (
                    <li key={i} className="border border-border rounded-xl p-3 bg-muted/30">
                      <p className="text-xs font-semibold text-primary mb-1">{o.segment}</p>
                      <p className="text-sm text-foreground mb-1">{o.offer}</p>
                      <p className="text-xs text-muted-foreground italic">{o.rationale}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// ── end LoyaltyAISection ──────────────────────────────────────────────────────

export default function LoyaltyTiers() {
  const notify = useNotify();
  const { data: tiers = [], isLoading } = useGetLoyaltyTiersQuery();
  const [createTier, { isLoading: creating }] = useCreateLoyaltyTierMutation();
  const [updateTier, { isLoading: updating }] = useUpdateLoyaltyTierMutation();
  const [deleteTier] = useDeleteLoyaltyTierMutation();
  const [seedTiers, { isLoading: seeding }] = useSeedLoyaltyTiersMutation();

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<TierForm>(defaultForm);
  const [benefitInput, setBenefitInput] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditId(null);
    setForm(defaultForm);
    setBenefitInput('');
    setShowModal(true);
  };

  const openEdit = (tier: any) => {
    setEditId(tier.id);
    setForm({
      name: tier.name,
      minPoints: tier.minPoints,
      multiplier: Number(tier.multiplier),
      benefits: tier.benefits || [],
      icon: tier.icon || 'medal',
      color: tier.color || '#CD7F32',
      sortOrder: tier.sortOrder || 0,
    });
    setBenefitInput('');
    setShowModal(true);
  };

  const addBenefit = () => {
    const trimmed = benefitInput.trim();
    if (trimmed && !form.benefits.includes(trimmed)) {
      setForm((prev) => ({ ...prev, benefits: [...prev.benefits, trimmed] }));
      setBenefitInput('');
    }
  };

  const removeBenefit = (idx: number) => {
    setForm((prev) => ({ ...prev, benefits: prev.benefits.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      notify.error('Nome é obrigatório');
      return;
    }
    try {
      if (editId) {
        await updateTier({ id: editId, data: form }).unwrap();
        notify.success('Tier atualizado!');
      } else {
        await createTier(form).unwrap();
        notify.success('Tier criado!');
      }
      setShowModal(false);
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao salvar tier');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteTier(deleteId).unwrap();
      notify.success('Tier excluído!');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao excluir tier');
    } finally {
      setDeleteId(null);
    }
  };

  const handleSeed = async () => {
    try {
      await seedTiers().unwrap();
      notify.success('Tiers padrão criados!');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao criar tiers padrão');
    }
  };

  const getIcon = (iconName: string) => {
    return ICON_MAP[iconName] || Medal;
  };

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Tiers de Fidelidade"
        description="Níveis de fidelidade com multiplicadores de pontos e benefícios exclusivos"
        actions={
          <div className="flex gap-2">
            {tiers.length === 0 && (
              <Button variant="outline" onClick={handleSeed} loading={seeding}>
                <Sparkles className="w-4 h-4" />
                Gerar Tiers Padrão
              </Button>
            )}
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Novo Tier
            </Button>
          </div>
        }
      />

      {/* Tier cards */}
      {tiers.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card shadow-sm">
          <EmptyState
            icon={<Crown className="w-6 h-6" />}
            title="Nenhum tier cadastrado"
            description="Crie tiers de fidelidade para motivar seus clientes com níveis e benefícios."
            action={
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleSeed} loading={seeding}>
                  <Sparkles className="w-4 h-4" />
                  Gerar Tiers Padrão
                </Button>
                <Button onClick={openCreate}>
                  <Plus className="w-4 h-4" />
                  Novo Tier
                </Button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tiers.map((tier: any) => {
            const IconComp = getIcon(tier.icon);
            return (
              <div
                key={tier.id}
                className="group rounded-2xl border border-border bg-card shadow-sm p-6 hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${tier.color}22` }}
                    >
                      <IconComp className="w-6 h-6" style={{ color: tier.color }} />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground leading-tight">{tier.name}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {tier.minPoints.toLocaleString('pt-BR')} pontos mín.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                    <button
                      onClick={() => openEdit(tier)}
                      className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                      title="Editar tier"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteId(tier.id)}
                      className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                      title="Excluir tier"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Multiplier badge */}
                <div className="mb-4">
                  <span
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold"
                    style={{
                      backgroundColor: `${tier.color}22`,
                      color: tier.color,
                    }}
                  >
                    {Number(tier.multiplier)}x pontos
                  </span>
                </div>

                {/* Benefits list */}
                {tier.benefits && tier.benefits.length > 0 && (
                  <ul className="space-y-1.5 border-t border-border/60 pt-4">
                    {tier.benefits.map((b: string, i: number) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* AI Section — preserved intact */}
      <LoyaltyAISection />

      {/* Create / Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Editar Tier' : 'Novo Tier'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-4"
        >
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Nome <span className="text-destructive">*</span>
            </label>
            <input
              className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-colors"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Ex: Bronze, Prata, Ouro..."
            />
          </div>

          {/* Points + Multiplier */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Pontos mínimos</label>
              <input
                type="number"
                className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-colors"
                value={form.minPoints}
                onChange={(e) => setForm((prev) => ({ ...prev, minPoints: Number(e.target.value) }))}
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Multiplicador</label>
              <input
                type="number"
                step="0.1"
                className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-colors"
                value={form.multiplier}
                onChange={(e) => setForm((prev) => ({ ...prev, multiplier: Number(e.target.value) }))}
                min={1}
              />
            </div>
          </div>

          {/* Icon picker */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Ícone</label>
            <div className="flex gap-2">
              {ICON_OPTIONS.map((opt) => {
                const Icon = ICON_MAP[opt.value];
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, icon: opt.value }))}
                    className={cn(
                      'p-3 rounded-xl border-2 transition-colors',
                      form.icon === opt.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border hover:border-border/80 text-muted-foreground',
                    )}
                    title={opt.label}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color picker */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Cor</label>
            <div className="flex gap-2 flex-wrap">
              {COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, color: opt.value }))}
                  className={cn(
                    'w-10 h-10 rounded-xl border-2 transition-all',
                    form.color === opt.value
                      ? 'border-foreground scale-110 shadow-sm'
                      : 'border-border hover:scale-105',
                  )}
                  style={{ backgroundColor: opt.value }}
                  title={opt.label}
                />
              ))}
            </div>
          </div>

          {/* Sort order */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Ordem</label>
            <input
              type="number"
              className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-colors"
              value={form.sortOrder}
              onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))}
              min={0}
            />
          </div>

          {/* Benefits */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Benefícios</label>
            <div className="flex gap-2 mb-2">
              <input
                className="flex-1 px-4 py-2.5 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-colors"
                value={benefitInput}
                onChange={(e) => setBenefitInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBenefit();
                  }
                }}
                placeholder="Adicionar benefício e pressionar Enter"
              />
              <Button type="button" variant="outline" size="sm" onClick={addBenefit}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {form.benefits.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.benefits.map((b, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted rounded-full text-sm text-foreground"
                  >
                    {b}
                    <button
                      type="button"
                      onClick={() => removeBenefit(i)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Modal footer */}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={creating || updating}>
              {editId ? 'Salvar alterações' : 'Criar tier'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir Tier"
        message="Tem certeza que deseja excluir este tier de fidelidade? Esta ação não pode ser desfeita."
      />
    </div>
  );
}
