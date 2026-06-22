import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, MapPin, Clock } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import { useGetDeliveryZonesQuery, useDeleteDeliveryZoneMutation } from '@/api/adminApi';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { formatPrice } from '@/utils/formatPrice';

export default function DeliveryZoneList() {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const notify = useNotify();
  const { data: zones = [], isLoading } = useGetDeliveryZonesQuery();
  const [deleteZone, { isLoading: isDeleting }] = useDeleteDeliveryZoneMutation();

  const filtered = useMemo(() => {
    if (!search.trim()) return zones;
    const term = search.toLowerCase();
    return zones.filter((zone: any) =>
      zone.name?.toLowerCase().includes(term),
    );
  }, [zones, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteZone(deleteTarget.id).unwrap();
      notify.success('Zona de entrega excluida com sucesso!');
    } catch {
      notify.error('Erro ao excluir zona de entrega. Tente novamente.');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = !!search.trim();

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Zonas de Entrega"
        description={
          zones.length > 0
            ? `${zones.length} zona${zones.length !== 1 ? 's' : ''} cadastrada${zones.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Link to="/admin/delivery-zones/new">
            <Button>
              <Plus className="w-4 h-4" />
              Nova Zona
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nome..."
          className="flex-1"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<MapPin className="w-6 h-6" />}
            title={isFiltering ? 'Nenhuma zona encontrada' : 'Nenhuma zona de entrega cadastrada'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe a busca.'
                : 'Crie sua primeira zona de entrega para definir areas de cobertura e taxas.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/delivery-zones/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Criar primeira zona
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
                    Zona
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Taxa
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Bairros
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tempo
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((zone: any) => (
                  <tr key={zone.id} className="group hover:bg-muted/40 transition-colors duration-100">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 ring-1 ring-border">
                          <MapPin className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium text-foreground leading-snug">
                          {zone.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-foreground tabular-nums">
                      {formatPrice(zone.fee)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="secondary">
                        {zone.neighborhoods?.length ?? 0} bairro{(zone.neighborhoods?.length ?? 0) !== 1 ? 's' : ''}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{zone.minDeliveryTime}–{zone.maxDeliveryTime} min</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                        <Link to={`/admin/delivery-zones/${zone.id}/edit`}>
                          <button
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() => setDeleteTarget({ id: zone.id, name: zone.name })}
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
              {filtered.length} zona{filtered.length !== 1 ? 's' : ''}
              {isFiltering && zones.length !== filtered.length && (
                <> de {zones.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Zona de Entrega"
        message={`Tem certeza que deseja excluir a zona "${deleteTarget?.name}"? Esta acao nao pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
