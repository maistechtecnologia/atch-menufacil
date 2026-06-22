import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Ticket, Percent, DollarSign } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import { useGetCouponsQuery, useDeleteCouponMutation } from '@/api/adminApi';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatPrice } from '@/utils/formatPrice';

function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('pt-BR');
}

export default function CouponList() {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; code: string } | null>(null);

  const notify = useNotify();
  const { data: coupons = [], isLoading } = useGetCouponsQuery();
  const [deleteCoupon, { isLoading: isDeleting }] = useDeleteCouponMutation();

  const filtered = useMemo(() => {
    if (!search.trim()) return coupons;
    const term = search.toLowerCase();
    return coupons.filter((coupon: any) =>
      coupon.code?.toLowerCase().includes(term),
    );
  }, [coupons, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCoupon(deleteTarget.id).unwrap();
      notify.success('Cupom excluido com sucesso!');
    } catch {
      notify.error('Erro ao excluir cupom. Tente novamente.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = !!search;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Cupons"
        description={
          coupons.length > 0
            ? `${coupons.length} cupom${coupons.length !== 1 ? 'ns' : ''} cadastrado${coupons.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Link to="/admin/coupons/new">
            <Button>
              <Plus className="w-4 h-4" />
              Novo cupom
            </Button>
          </Link>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por código..."
          className="flex-1"
        />
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Ticket className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhum cupom cadastrado'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe a busca para ver todos os cupons.'
                : 'Comece criando seu primeiro cupom de desconto. Ele poderá ser usado pelos clientes no checkout.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/coupons/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Criar primeiro cupom
                  </Button>
                </Link>
              ) : (
                <Button variant="outline" onClick={() => setSearch('')}>
                  Limpar busca
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Código
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Desconto
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Pedido mín.
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Usos
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Validade
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((coupon: any) => (
                  <tr
                    key={coupon.id}
                    className="group hover:bg-muted/40 transition-colors duration-100"
                  >
                    {/* Code */}
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-foreground tracking-wide">
                        {coupon.code}
                      </span>
                    </td>

                    {/* Type badge */}
                    <td className="px-4 py-3.5">
                      {coupon.discountType === 'percent' ? (
                        <Badge variant="info">
                          <Percent className="w-3 h-3" />
                          Percentual
                        </Badge>
                      ) : (
                        <Badge variant="success">
                          <DollarSign className="w-3 h-3" />
                          Fixo
                        </Badge>
                      )}
                    </td>

                    {/* Discount value */}
                    <td className="px-4 py-3.5 text-sm font-semibold text-foreground tabular-nums">
                      {coupon.discountType === 'percent'
                        ? `${coupon.discountValue}%`
                        : formatPrice(coupon.discountValue)}
                    </td>

                    {/* Min order */}
                    <td className="px-4 py-3.5 text-sm text-muted-foreground tabular-nums">
                      {coupon.minOrder ? formatPrice(coupon.minOrder) : (
                        <span className="text-muted-foreground/40 italic text-xs">Sem mínimo</span>
                      )}
                    </td>

                    {/* Uses */}
                    <td className="px-4 py-3.5 text-sm text-muted-foreground tabular-nums">
                      {coupon.currentUses ?? 0}
                      <span className="text-muted-foreground/40"> / </span>
                      {coupon.maxUses ?? '∞'}
                    </td>

                    {/* Validity */}
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">
                      <span>{formatDate(coupon.validFrom)}</span>
                      <span className="text-muted-foreground/40 mx-1">→</span>
                      <span>{formatDate(coupon.validUntil)}</span>
                    </td>

                    {/* Row actions */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <Link to={`/admin/coupons/${coupon.id}/edit`}>
                          <button
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() => setDeleteTarget({ id: coupon.id, code: coupon.code })}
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

          {/* Table footer: item count */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} cupom{filtered.length !== 1 ? 'ns' : ''}
              {isFiltering && coupons.length !== filtered.length && (
                <> de {coupons.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Cupom"
        message={`Tem certeza que deseja excluir o cupom "${deleteTarget?.code}"? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
