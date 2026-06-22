import { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  GripVertical,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  ToggleRight,
  ToggleLeft,
  DollarSign,
  X,
  Minus,
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useDeleteProductMutation,
  useReorderProductsMutation,
  useBulkProductActionMutation,
} from '@/api/adminApi';
import { usePermission } from '@/hooks/usePermission';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';

interface SortableRowProps {
  product: any;
  onDelete: (product: { id: string; name: string }) => void;
  categoriesMap: Record<string, string>;
  selected: boolean;
  onToggleSelect: (id: string) => void;
}

function SortableRow({ product, onDelete, categoriesMap, selected, onToggleSelect }: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={cn(
        'group hover:bg-muted/40 transition-colors duration-100',
        selected && 'bg-primary/5',
        isDragging && 'shadow-lg rounded-xl',
      )}
    >
      {/* Select */}
      <td className="px-3 py-3.5 w-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(product.id);
          }}
          className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
        >
          {selected ? (
            <CheckSquare className="w-4 h-4 text-primary" />
          ) : (
            <Square className="w-4 h-4" />
          )}
        </button>
      </td>

      {/* Drag handle */}
      <td className="px-3 py-3.5 w-10">
        <button
          type="button"
          className="p-1 rounded text-muted-foreground/40 hover:text-muted-foreground cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity duration-100"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </td>

      {/* Product name + image */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-9 h-9 rounded-lg object-cover flex-shrink-0 ring-1 ring-border"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 ring-1 ring-border">
              <Package className="w-4 h-4 text-muted-foreground/50" />
            </div>
          )}
          <span className="font-medium text-sm text-foreground leading-snug">
            {product.name}
          </span>
        </div>
      </td>

      {/* Category */}
      <td className="px-4 py-3.5 text-sm text-muted-foreground">
        {categoriesMap[product.category_id] ?? (
          <span className="text-muted-foreground/40 italic text-xs">Sem categoria</span>
        )}
      </td>

      {/* Price */}
      <td className="px-4 py-3.5 text-sm font-semibold text-foreground tabular-nums">
        {formatPrice(product.base_price)}
      </td>

      {/* Status badge */}
      <td className="px-4 py-3.5">
        {product.is_active ? (
          <Badge variant="success">
            <Eye className="w-3 h-3" />
            Ativo
          </Badge>
        ) : (
          <Badge variant="default">
            <EyeOff className="w-3 h-3" />
            Inativo
          </Badge>
        )}
      </td>

      {/* Row actions */}
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
          <Link to={`/admin/products/${product.id}/edit`}>
            <button
              className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
              title="Editar"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </Link>
          <button
            onClick={() => onDelete({ id: product.id, name: product.name })}
            className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            title="Excluir"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function ProductList() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [priceAdjustModal, setPriceAdjustModal] = useState(false);
  const [adjustmentType, setAdjustmentType] = useState<'percent' | 'fixed'>('percent');
  const [adjustmentValue, setAdjustmentValue] = useState('');

  const notify = useNotify();
  const { hasPermission } = usePermission();
  const { data: products = [], isLoading } = useGetProductsQuery();
  const { data: categories = [] } = useGetCategoriesQuery();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [reorderProducts] = useReorderProductsMutation();
  const [bulkAction, { isLoading: isBulkLoading }] = useBulkProductActionMutation();

  const categoriesMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((cat: any) => {
      map[cat.id] = cat.name;
    });
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    let result = [...products];
    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter((p: any) => p.name?.toLowerCase().includes(term));
    }
    if (categoryFilter) {
      result = result.filter((p: any) => p.category_id === categoryFilter);
    }
    result.sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    return result;
  }, [products, search, categoryFilter]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = filtered.findIndex((p: any) => p.id === active.id);
      const newIndex = filtered.findIndex((p: any) => p.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(filtered, oldIndex, newIndex);
      const items = reordered.map((p: any, index: number) => ({
        id: p.id,
        sort_order: index,
      }));

      reorderProducts({ items });
    },
    [filtered, reorderProducts],
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget.id).unwrap();
      notify.success('Produto excluido com sucesso!');
    } catch {
      notify.error('Erro ao excluir produto.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    const allIds = filtered.map((p: any) => p.id);
    if (selectedIds.length === allIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allIds);
    }
  };

  const handleBulkActivate = async () => {
    try {
      await bulkAction({ action: 'activate', ids: selectedIds }).unwrap();
      notify.success(`${selectedIds.length} produto(s) ativado(s)!`);
      setSelectedIds([]);
    } catch {
      notify.error('Erro ao ativar produtos.');
    }
  };

  const handleBulkDeactivate = async () => {
    try {
      await bulkAction({ action: 'deactivate', ids: selectedIds }).unwrap();
      notify.success(`${selectedIds.length} produto(s) desativado(s)!`);
      setSelectedIds([]);
    } catch {
      notify.error('Erro ao desativar produtos.');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await bulkAction({ action: 'delete', ids: selectedIds }).unwrap();
      notify.success(`${selectedIds.length} produto(s) excluido(s)!`);
      setSelectedIds([]);
    } catch {
      notify.error('Erro ao excluir produtos.');
    } finally {
      setBulkDeleteConfirm(false);
    }
  };

  const handleBulkPriceAdjust = async () => {
    const value = parseFloat(adjustmentValue);
    if (isNaN(value)) {
      notify.error('Informe um valor valido.');
      return;
    }
    try {
      await bulkAction({
        action: 'adjust_price',
        ids: selectedIds,
        value,
        adjustment_type: adjustmentType,
      }).unwrap();
      notify.success(`Preço de ${selectedIds.length} produto(s) atualizado!`);
      setSelectedIds([]);
      setPriceAdjustModal(false);
      setAdjustmentValue('');
    } catch {
      notify.error('Erro ao reajustar preços.');
    }
  };

  const pricePreview = useMemo(() => {
    const value = parseFloat(adjustmentValue);
    if (isNaN(value)) return [];
    return products
      .filter((p: any) => selectedIds.includes(p.id))
      .map((p: any) => {
        const currentPrice = Number(p.base_price);
        let newPrice: number;
        if (adjustmentType === 'percent') {
          newPrice = currentPrice * (1 + value / 100);
        } else {
          newPrice = currentPrice + value;
        }
        newPrice = Math.max(0, Math.round(newPrice * 100) / 100);
        return { name: p.name, currentPrice, newPrice };
      });
  }, [products, selectedIds, adjustmentType, adjustmentValue]);

  if (isLoading) return <ListPageSkeleton />;

  const allSelected = filtered.length > 0 && selectedIds.length === filtered.length;
  const someSelected = selectedIds.length > 0;
  const isFiltering = !!(search || categoryFilter);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Produtos"
        description={products.length > 0 ? `${products.length} produto${products.length !== 1 ? 's' : ''} cadastrado${products.length !== 1 ? 's' : ''}` : undefined}
        actions={
          <Link to="/admin/products/new">
            <Button>
              <Plus className="w-4 h-4" />
              Novo produto
            </Button>
          </Link>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nome..."
          className="flex-1"
        />
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="sm:w-52"
        >
          <option value="">Todas as categorias</option>
          {categories.map((cat: any) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhum produto cadastrado'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe os filtros para ver todos os produtos.'
                : 'Comece adicionando seu primeiro produto. Ele aparecerá no cardápio assim que for ativado.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/products/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Criar primeiro produto
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => { setSearch(''); setCategoryFilter(''); }}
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
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {/* Select-all */}
                    <th className="w-10 px-3 py-3">
                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {allSelected ? (
                          <CheckSquare className="w-4 h-4 text-primary" />
                        ) : someSelected ? (
                          <Minus className="w-4 h-4 text-primary" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    {/* Drag */}
                    <th className="w-10 px-3 py-3" />
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Produto
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Categoria
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Preço
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Status
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <SortableContext
                  items={filtered.map((p: any) => p.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <tbody className="divide-y divide-border/60">
                    {filtered.map((product: any) => (
                      <SortableRow
                        key={product.id}
                        product={product}
                        onDelete={setDeleteTarget}
                        categoriesMap={categoriesMap}
                        selected={selectedIds.includes(product.id)}
                        onToggleSelect={toggleSelect}
                      />
                    ))}
                  </tbody>
                </SortableContext>
              </table>
            </DndContext>
          </div>

          {/* Table footer: item count */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {filtered.length} produto{filtered.length !== 1 ? 's' : ''}
              {isFiltering && products.length !== filtered.length && (
                <> de {products.length} total</>
              )}
            </span>
            {someSelected && (
              <span className="text-xs text-muted-foreground">
                {selectedIds.length} selecionado{selectedIds.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {someSelected && hasPermission('product:update') && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl bg-gray-900 px-5 py-2.5 text-white shadow-2xl ring-1 ring-white/10">
          <span className="text-xs font-semibold text-gray-300 whitespace-nowrap pr-1">
            {selectedIds.length} selecionado{selectedIds.length !== 1 ? 's' : ''}
          </span>
          <div className="w-px h-5 bg-gray-700 mx-1" />
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-gray-800 hover:text-white text-xs"
            onClick={handleBulkActivate}
            disabled={isBulkLoading}
          >
            <ToggleRight className="w-3.5 h-3.5" />
            Ativar
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-gray-800 hover:text-white text-xs"
            onClick={handleBulkDeactivate}
            disabled={isBulkLoading}
          >
            <ToggleLeft className="w-3.5 h-3.5" />
            Desativar
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-gray-800 hover:text-white text-xs"
            onClick={() => {
              setAdjustmentValue('');
              setAdjustmentType('percent');
              setPriceAdjustModal(true);
            }}
            disabled={isBulkLoading}
          >
            <DollarSign className="w-3.5 h-3.5" />
            Reajustar preço
          </Button>
          {hasPermission('product:delete') && (
            <Button
              size="sm"
              variant="ghost"
              className="text-red-400 hover:bg-red-900/30 hover:text-red-300 text-xs"
              onClick={() => setBulkDeleteConfirm(true)}
              disabled={isBulkLoading}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir
            </Button>
          )}
          <button
            onClick={() => setSelectedIds([])}
            className="ml-1 p-1.5 rounded-lg hover:bg-gray-800 transition-colors text-gray-400 hover:text-white"
            title="Desmarcar todos"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Single Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Produto"
        message={`Tem certeza que deseja excluir o produto "${deleteTarget?.name}"? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />

      {/* Bulk Delete Confirm */}
      <ConfirmDialog
        open={bulkDeleteConfirm}
        onClose={() => setBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Excluir Produtos"
        message={`Tem certeza que deseja excluir ${selectedIds.length} produto(s)? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir Todos"
        loading={isBulkLoading}
      />

      {/* Price Adjustment Modal */}
      <Modal
        open={priceAdjustModal}
        onClose={() => setPriceAdjustModal(false)}
        title="Reajustar Preços"
      >
        <form
          onSubmit={(e) => { e.preventDefault(); handleBulkPriceAdjust(); }}
          className="space-y-4"
        >
          <p className="text-sm text-muted-foreground">
            Ajuste o preço de{' '}
            <span className="font-semibold text-foreground">{selectedIds.length}</span>{' '}
            produto{selectedIds.length !== 1 ? 's' : ''} selecionado{selectedIds.length !== 1 ? 's' : ''}.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground block">
                Tipo de ajuste
              </label>
              <Select
                value={adjustmentType}
                onChange={(e) => setAdjustmentType(e.target.value as 'percent' | 'fixed')}
              >
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground block">
                Valor
              </label>
              <Input
                type="number"
                step={adjustmentType === 'percent' ? '1' : '0.01'}
                placeholder={adjustmentType === 'percent' ? 'Ex: 10 ou -5' : 'Ex: 2.50'}
                value={adjustmentValue}
                onChange={(e) => setAdjustmentValue(e.target.value)}
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Use valores negativos para reduzir o preco.
          </p>

          {/* Price preview table */}
          {pricePreview.length > 0 && (
            <div className="border border-border rounded-xl overflow-hidden max-h-48 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Produto
                    </th>
                    <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Atual
                    </th>
                    <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Novo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pricePreview.map((item) => (
                    <tr key={item.name}>
                      <td className="px-3 py-2 text-foreground text-xs">{item.name}</td>
                      <td className="px-3 py-2 text-right text-muted-foreground tabular-nums text-xs">
                        {formatPrice(item.currentPrice)}
                      </td>
                      <td
                        className={cn(
                          'px-3 py-2 text-right font-semibold tabular-nums text-xs',
                          item.newPrice > item.currentPrice ? 'text-red-600' : 'text-emerald-600',
                        )}
                      >
                        {formatPrice(item.newPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPriceAdjustModal(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!adjustmentValue || isBulkLoading}
              loading={isBulkLoading}
            >
              <DollarSign className="w-4 h-4" />
              Aplicar reajuste
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
