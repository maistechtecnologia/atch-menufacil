import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Truck, Eye } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import { useGetDeliveryPersonsQuery, useDeleteDeliveryPersonMutation } from '@/api/adminApi';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatPhone } from '@/utils/formatPhone';

export default function DeliveryPersonList() {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const notify = useNotify();
  const { data: persons = [], isLoading } = useGetDeliveryPersonsQuery();
  const [deletePerson, { isLoading: isDeleting }] = useDeleteDeliveryPersonMutation();

  const filtered = useMemo(() => {
    if (!search.trim()) return persons;
    const term = search.toLowerCase();
    return persons.filter(
      (p: any) =>
        p.name?.toLowerCase().includes(term) ||
        p.phone?.includes(term),
    );
  }, [persons, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePerson(deleteTarget.id).unwrap();
      notify.success('Entregador excluido com sucesso!');
    } catch {
      notify.error('Erro ao excluir entregador. Tente novamente.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = !!search.trim();

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Entregadores"
        description={
          persons.length > 0
            ? `${persons.length} entregador${persons.length !== 1 ? 'es' : ''} cadastrado${persons.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Link to="/admin/delivery-persons/new">
            <Button>
              <Plus className="w-4 h-4" />
              Novo Entregador
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nome ou telefone..."
          className="flex-1"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Truck className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum entregador encontrado' : 'Nenhum entregador cadastrado'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe a busca.'
                : 'Cadastre seu primeiro entregador para gerenciar as entregas.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/delivery-persons/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Cadastrar entregador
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
                    Entregador
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Telefone
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Veiculo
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
                {filtered.map((person: any) => (
                  <tr key={person.id} className="group hover:bg-muted/40 transition-colors duration-100">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 ring-1 ring-border">
                          <Truck className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium text-foreground leading-snug">
                          {person.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground tabular-nums">
                      {formatPhone(person.phone)}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {person.vehicle || (
                        <span className="text-muted-foreground/40 italic text-xs">Não informado</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {person.isActive ? (
                        <Badge variant="success">Ativo</Badge>
                      ) : (
                        <Badge variant="default">Inativo</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <Link to={`/admin/delivery-persons/${person.id}`}>
                          <button
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Ver detalhes"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                        <Link to={`/admin/delivery-persons/${person.id}/edit`}>
                          <button
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() => setDeleteTarget({ id: person.id, name: person.name })}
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
              {filtered.length} entregador{filtered.length !== 1 ? 'es' : ''}
              {isFiltering && persons.length !== filtered.length && (
                <> de {persons.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Entregador"
        message={`Tem certeza que deseja excluir o entregador "${deleteTarget?.name}"? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
