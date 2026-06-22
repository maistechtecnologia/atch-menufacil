import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { useGetUnitsQuery, useDeleteUnitMutation } from '@/api/adminApi';

export default function UnitsList() {
  const navigate = useNavigate();
  const { data: units = [], isLoading } = useGetUnitsQuery();
  const [deleteUnit, { isLoading: isDeleting }] = useDeleteUnitMutation();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleDelete = async () => {
    if (deleteId) await deleteUnit(deleteId);
    setDeleteId(null);
  };

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Unidades"
        description={
          units.length > 0
            ? `${units.length} unidade${units.length !== 1 ? 's' : ''} cadastrada${units.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Button onClick={() => navigate('/admin/units/new')}>
            <Plus className="w-4 h-4" />
            Nova unidade
          </Button>
        }
      />

      {units.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Building2 className="w-6 h-6" />}
            title="Nenhuma unidade cadastrada"
            description="Crie sua primeira unidade para gerenciar múltiplas filiais."
            action={
              <Button onClick={() => navigate('/admin/units/new')}>
                <Plus className="w-4 h-4" />
                Criar primeira unidade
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
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Slug
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Endereço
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
                {units.map((unit: any) => (
                  <tr
                    key={unit.id}
                    className="group hover:bg-muted/40 transition-colors duration-100"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <div>
                          <span className="font-medium text-foreground text-sm leading-snug">
                            {unit.name}
                          </span>
                          {unit.isHeadquarters && (
                            <div className="mt-0.5">
                              <Badge variant="info">Matriz</Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-muted-foreground font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
                        {unit.slug}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">
                      {unit.address || (
                        <span className="text-muted-foreground/40 italic text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={unit.isActive ? 'success' : 'danger'}>
                        {unit.isActive ? 'Ativa' : 'Inativa'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <button
                          onClick={() => navigate(`/admin/units/${unit.id}`)}
                          className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteId(unit.id)}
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
              {units.length} unidade{units.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Desativar unidade"
        message="Tem certeza que deseja desativar esta unidade? Ela poderá ser reativada depois."
        loading={isDeleting}
      />
    </div>
  );
}
