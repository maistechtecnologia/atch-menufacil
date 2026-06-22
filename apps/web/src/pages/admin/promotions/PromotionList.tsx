import { useState } from 'react';
import {
  Tag,
  Percent,
  Clock,
  Calendar,
  Gift,
  Plus,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  useGetPromotionsQuery,
  useDeletePromotionMutation,
  useUpdatePromotionMutation,
} from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';
import PromotionFormModal from './PromotionFormModal';

const TYPE_LABELS: Record<string, string> = {
  combo: 'Combo',
  happyHour: 'Happy Hour',
  weekday: 'Dia da Semana',
  buyXGetY: 'Compre X Leve Y',
  discount: 'Desconto',
};

const TYPE_BADGE_VARIANTS: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  combo: 'info',
  happyHour: 'warning',
  weekday: 'success',
  buyXGetY: 'danger',
  discount: 'default',
};

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function PromotionList() {
  const notify = useNotify();
  const { data: promotions = [], isLoading } = useGetPromotionsQuery();
  const [deletePromotion, { isLoading: isDeleting }] = useDeletePromotionMutation();
  const [updatePromotion] = useUpdatePromotionMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const handleToggleActive = async (promo: any) => {
    try {
      await updatePromotion({ id: promo.id, data: { isActive: !promo.isActive } }).unwrap();
      notify.success(promo.isActive ? 'Promoção desativada.' : 'Promoção ativada!');
    } catch {
      notify.error('Erro ao atualizar promoção.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePromotion(deleteTarget.id).unwrap();
      notify.success('Promoção excluída com sucesso!');
    } catch {
      notify.error('Erro ao excluir promoção.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleEdit = (promo: any) => {
    setEditingPromo(promo);
    setFormOpen(true);
  };

  const handleCreate = () => {
    setEditingPromo(null);
    setFormOpen(true);
  };

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Promoções"
        description={
          promotions.length > 0
            ? `${promotions.length} promoção${promotions.length !== 1 ? 'ões' : ''} cadastrada${promotions.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Button onClick={handleCreate}>
            <Plus className="w-4 h-4" />
            Nova promoção
          </Button>
        }
      />

      {promotions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Tag className="w-6 h-6" />}
            title="Nenhuma promoção cadastrada"
            description="Crie sua primeira promoção para atrair mais clientes e aumentar as vendas."
            action={
              <Button onClick={handleCreate}>
                <Plus className="w-4 h-4" />
                Criar primeira promoção
              </Button>
            }
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Promoção
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Desconto
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Agenda
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {promotions.map((promo: any) => (
                  <tr
                    key={promo.id}
                    className={cn(
                      'group hover:bg-muted/40 transition-colors duration-100',
                      !promo.isActive && 'opacity-60',
                    )}
                  >
                    {/* Name + description */}
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-medium text-foreground leading-snug">{promo.name}</p>
                        {promo.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            {promo.description}
                          </p>
                        )}
                        {promo.type === 'buyXGetY' && promo.rules && (
                          <span className="inline-flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                            <Gift className="w-3 h-3" />
                            Compre {promo.rules.buyQuantity} leve{' '}
                            {(promo.rules.buyQuantity || 0) + (promo.rules.getQuantity || 0)}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Type badge */}
                    <td className="px-5 py-4">
                      <Badge variant={TYPE_BADGE_VARIANTS[promo.type] || 'default'}>
                        {TYPE_LABELS[promo.type] || promo.type}
                      </Badge>
                    </td>

                    {/* Discount value */}
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-foreground font-medium tabular-nums">
                        <Percent className="w-3.5 h-3.5 text-muted-foreground" />
                        {promo.discountType === 'percent'
                          ? `${promo.discountValue}%`
                          : formatPrice(promo.discountValue)}
                      </span>
                    </td>

                    {/* Schedule */}
                    <td className="px-5 py-4">
                      <div className="space-y-0.5 text-xs text-muted-foreground">
                        {promo.schedule?.days && promo.schedule.days.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {promo.schedule.days.map((d: number) => DAY_LABELS[d]).join(', ')}
                          </span>
                        )}
                        {promo.schedule?.startTime && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {promo.schedule.startTime} – {promo.schedule.endTime || '23:59'}
                          </span>
                        )}
                        {promo.validFrom && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(promo.validFrom).toLocaleDateString('pt-BR')}
                            {promo.validTo &&
                              ` – ${new Date(promo.validTo).toLocaleDateString('pt-BR')}`}
                          </span>
                        )}
                        {!promo.schedule?.days?.length &&
                          !promo.schedule?.startTime &&
                          !promo.validFrom && (
                            <span className="text-muted-foreground/40 italic">Sempre ativa</span>
                          )}
                      </div>
                    </td>

                    {/* Status badge */}
                    <td className="px-5 py-4">
                      {promo.isActive ? (
                        <Badge variant="success">
                          <Eye className="w-3 h-3" />
                          Ativa
                        </Badge>
                      ) : (
                        <Badge variant="default">
                          <EyeOff className="w-3 h-3" />
                          Inativa
                        </Badge>
                      )}
                    </td>

                    {/* Row actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <button
                          onClick={() => handleToggleActive(promo)}
                          className={cn(
                            'p-2 rounded-lg transition-colors',
                            promo.isActive
                              ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                              : 'text-muted-foreground hover:bg-muted',
                          )}
                          title={promo.isActive ? 'Desativar' : 'Ativar'}
                        >
                          {promo.isActive ? (
                            <ToggleRight className="w-4 h-4" />
                          ) : (
                            <ToggleLeft className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleEdit(promo)}
                          className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: promo.id, name: promo.name })}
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

          {/* Footer */}
          <div className="px-5 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {promotions.length} promoção{promotions.length !== 1 ? 'ões' : ''}
            </span>
          </div>
        </div>
      )}

      <PromotionFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingPromo(null);
        }}
        promotion={editingPromo}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Promoção"
        message={`Tem certeza que deseja excluir a promoção "${deleteTarget?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
