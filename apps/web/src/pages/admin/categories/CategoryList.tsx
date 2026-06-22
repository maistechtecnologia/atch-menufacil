import { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, FolderTree, Eye, EyeOff, GripVertical } from 'lucide-react';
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
import { useGetCategoriesQuery, useDeleteCategoryMutation, useUpdateCategoryMutation } from '@/api/adminApi';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';

interface SortableCategoryRowProps {
  category: any;
  disableDrag: boolean;
  onDelete: (category: { id: string; name: string }) => void;
}

function SortableCategoryRow({ category, disableDrag, onDelete }: SortableCategoryRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id, disabled: disableDrag });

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
        isDragging && 'shadow-lg rounded-xl',
      )}
    >
      {/* Drag handle */}
      <td className="px-3 py-3.5 w-10">
        <button
          type="button"
          className={cn(
            'p-1 rounded text-muted-foreground/40 hover:text-muted-foreground transition-colors',
            disableDrag
              ? 'opacity-0 cursor-default'
              : 'opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing duration-100',
          )}
          {...(disableDrag ? {} : { ...attributes, ...listeners })}
          aria-label="Reordenar"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </td>

      {/* Category name + image */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          {category.imageUrl ? (
            <img
              src={category.imageUrl}
              alt={category.name}
              className="w-9 h-9 rounded-lg object-cover flex-shrink-0 ring-1 ring-border"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 ring-1 ring-border">
              <FolderTree className="w-4 h-4 text-muted-foreground/50" />
            </div>
          )}
          <div className="min-w-0">
            <span className="font-medium text-sm text-foreground leading-snug block">
              {category.name}
            </span>
            {category.description && (
              <span className="text-xs text-muted-foreground truncate block max-w-xs">
                {category.description}
              </span>
            )}
          </div>
        </div>
      </td>

      {/* Status badge */}
      <td className="px-4 py-3.5">
        {category.isActive ? (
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
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
          <Link to={`/admin/categories/${category.id}/edit`}>
            <button
              className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
              title="Editar"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </Link>
          <button
            onClick={() => onDelete({ id: category.id, name: category.name })}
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

export default function CategoryList() {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const notify = useNotify();
  const { data: categories = [], isLoading } = useGetCategoriesQuery();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return categories;
    const term = search.toLowerCase();
    return categories.filter(
      (cat: any) =>
        cat.name?.toLowerCase().includes(term) ||
        cat.description?.toLowerCase().includes(term),
    );
  }, [categories, search]);

  const isSearching = search.trim().length > 0;

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = filtered.findIndex((c: any) => c.id === active.id);
      const newIndex = filtered.findIndex((c: any) => c.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove([...filtered], oldIndex, newIndex);

      try {
        await Promise.all(
          reordered.map((cat: any, index: number) =>
            updateCategory({ id: cat.id, data: { sortOrder: index } }).unwrap(),
          ),
        );
        notify.success('Ordem atualizada!');
      } catch {
        notify.error('Erro ao atualizar ordem.');
      }
    },
    [filtered, updateCategory, notify],
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory(deleteTarget.id).unwrap();
      notify.success('Categoria excluida com sucesso!');
    } catch {
      notify.error('Erro ao excluir categoria.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = isSearching;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Categorias"
        description={
          categories.length > 0
            ? `${categories.length} categoria${categories.length !== 1 ? 's' : ''} cadastrada${categories.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Link to="/admin/categories/new">
            <Button>
              <Plus className="w-4 h-4" />
              Nova categoria
            </Button>
          </Link>
        }
      />

      {/* Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nome ou descrição..."
          className="flex-1"
        />
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<FolderTree className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhuma categoria cadastrada'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe a busca para ver todas as categorias.'
                : 'Comece criando sua primeira categoria para organizar os produtos do cardápio.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/categories/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Criar primeira categoria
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
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {/* Drag */}
                    <th className="w-10 px-3 py-3" />
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Categoria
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
                  items={filtered.map((c: any) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <tbody className="divide-y divide-border/60">
                    {filtered.map((category: any) => (
                      <SortableCategoryRow
                        key={category.id}
                        category={category}
                        disableDrag={isSearching}
                        onDelete={setDeleteTarget}
                      />
                    ))}
                  </tbody>
                </SortableContext>
              </table>
            </DndContext>
          </div>

          {/* Table footer: item count */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} categoria{filtered.length !== 1 ? 's' : ''}
              {isFiltering && categories.length !== filtered.length && (
                <> de {categories.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Categoria"
        message={`Tem certeza que deseja excluir a categoria "${deleteTarget?.name}"? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
