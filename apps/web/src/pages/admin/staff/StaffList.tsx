import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Users, Shield, Building2, KeyRound } from 'lucide-react';
import { useGetStaffQuery, useDeleteStaffMutation } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useNotify } from '@/hooks/useNotify';

export default function StaffList() {
  const notify = useNotify();
  const { data: staff = [], isLoading } = useGetStaffQuery();
  const [deleteStaff, { isLoading: isDeleting }] = useDeleteStaffMutation();
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return staff;
    const term = search.toLowerCase();
    return staff.filter(
      (s: any) =>
        s.name?.toLowerCase().includes(term) ||
        s.email?.toLowerCase().includes(term),
    );
  }, [staff, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteStaff(deleteTarget.id).unwrap();
      notify.success('Membro desativado com sucesso!');
    } catch {
      notify.error('Erro ao desativar membro.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = !!search.trim();

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Equipe"
        description={
          staff.length > 0
            ? `${staff.length} membro${staff.length !== 1 ? 's' : ''} cadastrado${staff.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <div className="flex items-center gap-2">
            <Link to="/admin/staff/roles">
              <Button variant="outline">
                <KeyRound className="w-4 h-4" />
                Perfis de Acesso
              </Button>
            </Link>
            <Link to="/admin/staff/new">
              <Button>
                <Plus className="w-4 h-4" />
                Novo membro
              </Button>
            </Link>
          </div>
        }
      />

      {/* Search */}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por nome ou email..."
      />

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhum membro cadastrado'}
            description={
              isFiltering
                ? 'Tente outros termos para encontrar membros da equipe.'
                : 'Adicione membros da equipe para gerenciar o acesso ao sistema.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/staff/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Adicionar primeiro membro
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
                    Membro
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Perfil
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">
                    Unidade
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
                {filtered.map((member: any) => (
                  <tr
                    key={member.id}
                    className="group hover:bg-muted/40 transition-colors duration-100"
                  >
                    {/* Member name + email */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {member.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground leading-snug truncate">
                            {member.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role badge */}
                    <td className="px-4 py-3.5">
                      <Badge variant="info">
                        <Shield className="w-3 h-3" />
                        {member.role?.name || 'Sem perfil'}
                      </Badge>
                    </td>

                    {/* Unit */}
                    <td className="px-4 py-3.5 hidden sm:table-cell">
                      {member.unit ? (
                        <Badge variant="secondary">
                          <Building2 className="w-3 h-3" />
                          {member.unit.name}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground/40 italic">
                          Todas
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      {member.isActive ? (
                        <Badge variant="success">Ativo</Badge>
                      ) : (
                        <Badge variant="danger">Inativo</Badge>
                      )}
                    </td>

                    {/* Row actions */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <Link to={`/admin/staff/${member.id}/edit`}>
                          <button
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() =>
                            setDeleteTarget({ id: member.id, name: member.name })
                          }
                          className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                          title="Desativar"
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

          {/* Table footer */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} membro{filtered.length !== 1 ? 's' : ''}
              {isFiltering && staff.length !== filtered.length && (
                <> de {staff.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Desativar membro"
        message={`Tem certeza que deseja desativar "${deleteTarget?.name}"? Ele perdera acesso ao sistema.`}
        confirmLabel="Desativar"
        loading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
