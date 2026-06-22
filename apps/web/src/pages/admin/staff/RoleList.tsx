import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Shield, Lock } from 'lucide-react';
import { useGetRolesQuery, useDeleteRoleMutation } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useNotify } from '@/hooks/useNotify';

export default function RoleList() {
  const notify = useNotify();
  const { data: roles = [], isLoading } = useGetRolesQuery();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteRoleMutation();
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRole(deleteTarget.id).unwrap();
      notify.success('Perfil excluído com sucesso!');
    } catch {
      notify.error('Erro ao excluir perfil.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Perfis de Acesso"
        description="Crie perfis com permissões específicas para cada função do seu restaurante."
        backTo="/admin/staff"
        actions={
          <Link to="/admin/staff/roles/new">
            <Button>
              <Plus className="w-4 h-4" />
              Novo perfil
            </Button>
          </Link>
        }
      />

      {roles.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Shield className="w-6 h-6" />}
            title="Nenhum perfil cadastrado"
            description="Crie perfis para definir permissões específicas para cada função da equipe."
            action={
              <Link to="/admin/staff/roles/new">
                <Button>
                  <Plus className="w-4 h-4" />
                  Criar primeiro perfil
                </Button>
              </Link>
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
                    Perfil
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">
                    Permissões
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {roles.map((role: any) => (
                  <tr
                    key={role.id}
                    className="group hover:bg-muted/40 transition-colors duration-100"
                  >
                    {/* Role name + description */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                          <Shield className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground leading-snug">
                            {role.name}
                          </p>
                          {role.description && (
                            <p className="text-xs text-muted-foreground truncate max-w-xs">
                              {role.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Permission count */}
                    <td className="px-4 py-3.5 hidden sm:table-cell">
                      <span className="text-sm text-muted-foreground tabular-nums">
                        {role.permissions?.length || 0} permissão(ões)
                      </span>
                    </td>

                    {/* System default badge */}
                    <td className="px-4 py-3.5">
                      {role.isSystemDefault ? (
                        <Badge variant="secondary">
                          <Lock className="w-3 h-3" />
                          Padrão
                        </Badge>
                      ) : (
                        <Badge variant="info">Personalizado</Badge>
                      )}
                    </td>

                    {/* Row actions */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <Link to={`/admin/staff/roles/${role.id}/edit`}>
                          <button
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                        {!role.isSystemDefault && (
                          <button
                            onClick={() =>
                              setDeleteTarget({ id: role.id, name: role.name })
                            }
                            className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {roles.length} perfil{roles.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Excluir perfil"
        message={`Tem certeza que deseja excluir o perfil "${deleteTarget?.name}"? Membros com esse perfil perderão as permissões associadas.`}
        confirmLabel="Excluir"
        loading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
