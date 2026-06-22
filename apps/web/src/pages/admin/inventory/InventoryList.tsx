import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Package,
  AlertTriangle,
  Trash2,
  Pencil,
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import {
  useGetInventoryItemsQuery,
  useGetLowStockItemsQuery,
  useDeleteInventoryItemMutation,
  useCreateStockMovementMutation,
} from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';

export default function InventoryList() {
  const navigate = useNavigate();
  const notify = useNotify();

  const { data: items = [], isLoading } = useGetInventoryItemsQuery();
  const { data: lowStock = [] } = useGetLowStockItemsQuery();
  const [deleteItem, { isLoading: isDeleting }] = useDeleteInventoryItemMutation();
  const [createMovement] = useCreateStockMovementMutation();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [movementModal, setMovementModal] = useState<{
    item: any;
    type: 'entry' | 'exit' | 'adjustment';
  } | null>(null);
  const [movQty, setMovQty] = useState('');
  const [movReason, setMovReason] = useState('');
  const [movCost, setMovCost] = useState('');

  const categories = useMemo(
    () => [...new Set(items.map((i: any) => i.category).filter(Boolean))],
    [items],
  );

  const filtered = useMemo(() => {
    return items.filter((i: any) => {
      const term = search.toLowerCase();
      if (
        search &&
        !i.name.toLowerCase().includes(term) &&
        !i.sku?.toLowerCase().includes(term)
      )
        return false;
      if (categoryFilter && i.category !== categoryFilter) return false;
      return true;
    });
  }, [items, search, categoryFilter]);

  const lowStockIds = useMemo(() => new Set(lowStock.map((i: any) => i.id)), [lowStock]);

  const handleMovement = async () => {
    if (!movementModal || !movQty) return;
    try {
      await createMovement({
        itemId: movementModal.item.id,
        type: movementModal.type,
        quantity: parseFloat(movQty),
        unitCost: movCost ? parseFloat(movCost) : undefined,
        reason: movReason || undefined,
      }).unwrap();
      notify.success('Movimentação registrada com sucesso!');
    } catch {
      notify.error('Erro ao registrar movimentação.');
    } finally {
      setMovementModal(null);
      setMovQty('');
      setMovReason('');
      setMovCost('');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteItem(deleteTarget.id).unwrap();
      notify.success('Insumo excluído com sucesso!');
    } catch {
      notify.error('Erro ao excluir insumo.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const isFiltering = !!(search || categoryFilter);

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Estoque & Insumos"
        description={
          items.length > 0
            ? `${items.length} insumo${items.length !== 1 ? 's' : ''} cadastrado${items.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/inventory/movements')}
            >
              <BarChart3 className="w-4 h-4" />
              Movimentações
            </Button>
            <Button onClick={() => navigate('/admin/inventory/new')}>
              <Plus className="w-4 h-4" />
              Novo insumo
            </Button>
          </div>
        }
      />

      {/* Low-stock banner */}
      {lowStock.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800 mb-1.5">
              {lowStock.length} item{lowStock.length !== 1 ? 'ns' : ''} com estoque baixo
            </p>
            <div className="flex flex-wrap gap-1.5">
              {lowStock.map((item: any) => (
                <Badge key={item.id} variant="warning" className="text-xs">
                  {item.name}: {Number(item.currentStock).toFixed(1)} {item.unit}
                </Badge>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/inventory/alerts')}
            className="text-xs font-medium text-amber-700 hover:text-amber-900 whitespace-nowrap transition-colors"
          >
            Ver detalhes
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nome ou SKU..."
          className="flex-1"
        />
        {categories.length > 0 && (
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="sm:w-52"
          >
            <option value="">Todas as categorias</option>
            {categories.map((c: string) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        )}
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhum insumo cadastrado'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe os filtros para ver todos os insumos.'
                : 'Comece cadastrando seu primeiro insumo para controlar o estoque.'
            }
            action={
              !isFiltering ? (
                <Button onClick={() => navigate('/admin/inventory/new')}>
                  <Plus className="w-4 h-4" />
                  Cadastrar insumo
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setCategoryFilter('');
                  }}
                >
                  Limpar filtros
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
                    Insumo
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Categoria
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Estoque atual
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Mínimo
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Custo unit.
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((item: any) => {
                  const isLow = lowStockIds.has(item.id);
                  const isOut = Number(item.currentStock) === 0;
                  return (
                    <tr
                      key={item.id}
                      className="group hover:bg-muted/40 transition-colors duration-100"
                    >
                      {/* Name + SKU */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                            <Package className="w-3.5 h-3.5 text-muted-foreground/50" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground leading-snug">
                              {item.name}
                            </p>
                            {item.sku && (
                              <p className="text-xs text-muted-foreground">{item.sku}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">
                        {item.category || (
                          <span className="text-muted-foreground/40 italic text-xs">
                            Sem categoria
                          </span>
                        )}
                      </td>

                      {/* Current stock */}
                      <td
                        className={cn(
                          'px-4 py-3.5 text-right text-sm font-semibold tabular-nums',
                          isOut
                            ? 'text-red-600'
                            : isLow
                              ? 'text-amber-600'
                              : 'text-foreground',
                        )}
                      >
                        {Number(item.currentStock).toFixed(1)} {item.unit}
                      </td>

                      {/* Min stock */}
                      <td className="px-4 py-3.5 text-right text-sm text-muted-foreground tabular-nums">
                        {Number(item.minStock).toFixed(1)} {item.unit}
                      </td>

                      {/* Cost */}
                      <td className="px-4 py-3.5 text-right text-sm text-muted-foreground tabular-nums">
                        {formatPrice(item.costPrice)}
                      </td>

                      {/* Status badge */}
                      <td className="px-4 py-3.5">
                        {isOut ? (
                          <Badge variant="danger">Zerado</Badge>
                        ) : isLow ? (
                          <Badge variant="warning">
                            <AlertTriangle className="w-3 h-3" />
                            Baixo
                          </Badge>
                        ) : (
                          <Badge variant="success">Normal</Badge>
                        )}
                      </td>

                      {/* Row actions */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                          <button
                            type="button"
                            onClick={() => setMovementModal({ item, type: 'entry' })}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600 transition-colors"
                            title="Registrar entrada"
                          >
                            <ArrowDownCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovementModal({ item, type: 'exit' })}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors"
                            title="Registrar saída"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovementModal({ item, type: 'adjustment' })}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-blue-500/10 hover:text-blue-600 transition-colors"
                            title="Ajuste manual"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/inventory/${item.id}`)}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: item.id, name: item.name })}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} insumo{filtered.length !== 1 ? 's' : ''}
              {isFiltering && items.length !== filtered.length && (
                <> de {items.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Movement Modal */}
      {movementModal && (
        <Modal
          open
          onClose={() => setMovementModal(null)}
          title={`${
            movementModal.type === 'entry'
              ? 'Entrada'
              : movementModal.type === 'exit'
                ? 'Saída'
                : 'Ajuste manual'
          } — ${movementModal.item.name}`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleMovement();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground block">
                Quantidade ({movementModal.item.unit})
              </label>
              <Input
                type="number"
                value={movQty}
                onChange={(e) => setMovQty(e.target.value)}
                placeholder="0"
                autoFocus
                step="0.1"
                min="0"
              />
              <p className="text-xs text-muted-foreground">
                Estoque atual: {Number(movementModal.item.currentStock).toFixed(1)}{' '}
                {movementModal.item.unit}
              </p>
            </div>

            {movementModal.type === 'entry' && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground block">
                  Custo unitário (R$)
                </label>
                <Input
                  type="number"
                  value={movCost}
                  onChange={(e) => setMovCost(e.target.value)}
                  placeholder={String(movementModal.item.costPrice)}
                  step="0.01"
                  min="0"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground block">
                Motivo <span className="text-muted-foreground font-normal">(opcional)</span>
              </label>
              <Input
                value={movReason}
                onChange={(e) => setMovReason(e.target.value)}
                placeholder="Ex: Compra fornecedor, perda, inventário..."
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMovementModal(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={!movQty}>
                Confirmar{' '}
                {movementModal.type === 'entry'
                  ? 'entrada'
                  : movementModal.type === 'exit'
                    ? 'saída'
                    : 'ajuste'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Excluir insumo"
        message={`Tem certeza que deseja excluir "${deleteTarget?.name}"? Todas as movimentações e fichas técnicas vinculadas serão removidas.`}
        confirmLabel="Excluir"
        loading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
