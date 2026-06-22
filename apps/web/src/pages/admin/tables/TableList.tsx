import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  QrCode,
  Users,
  Printer,
  LayoutGrid,
} from 'lucide-react';
import {
  useGetTablesQuery,
  useDeleteTableMutation,
  useUpdateTableStatusMutation,
} from '@/api/adminApi';
import { useAppSelector } from '@/store/hooks';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import { PageHeader } from '@/components/ui/PageHeader';

const statusConfig: Record<
  string,
  { label: string; variant: 'success' | 'danger' | 'warning' | 'default' }
> = {
  available: { label: 'Disponível', variant: 'success' },
  occupied: { label: 'Ocupada', variant: 'danger' },
  reserved: { label: 'Reservada', variant: 'warning' },
  maintenance: { label: 'Manutenção', variant: 'default' },
};

export default function TableList() {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; number: number } | null>(null);
  const [qrTable, setQrTable] = useState<{ id: string; number: number } | null>(null);

  const tenantSlug = useAppSelector((state) => state.adminAuth.tenantSlug);

  const { data: tables = [], isLoading } = useGetTablesQuery();
  const [deleteTable, { isLoading: isDeleting }] = useDeleteTableMutation();
  const [updateTableStatus] = useUpdateTableStatusMutation();

  const filtered = useMemo(() => {
    if (!search.trim()) return tables;
    const term = search.toLowerCase();
    return tables.filter(
      (table: any) =>
        String(table.number).includes(term) ||
        table.label?.toLowerCase().includes(term),
    );
  }, [tables, search]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTable(deleteTarget.id).unwrap();
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleToggleActive = async (table: any) => {
    const newStatus = table.status === 'maintenance' ? 'available' : 'maintenance';
    await updateTableStatus({ id: table.id, status: newStatus }).unwrap();
  };

  const qrUrl = qrTable
    ? `${window.location.origin}/${tenantSlug}/mesa/${qrTable.number}`
    : '';

  const handlePrintQr = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code - Mesa ${qrTable?.number}</title>
          <style>
            body { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; font-family: sans-serif; margin: 0; }
            h1 { font-size: 24px; margin-bottom: 16px; }
            p { font-size: 14px; color: #666; margin-top: 12px; }
            img { width: 256px; height: 256px; }
          </style>
        </head>
        <body>
          <h1>Mesa ${qrTable?.number}</h1>
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(qrUrl)}" alt="QR Code" />
          <p>${qrUrl}</p>
          <script>window.onload = function() { window.print(); window.close(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = !!search;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Mesas"
        description={
          tables.length > 0
            ? `${tables.length} mesa${tables.length !== 1 ? 's' : ''} cadastrada${tables.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Link to="/admin/tables/new">
            <Button>
              <Plus className="w-4 h-4" />
              Nova mesa
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por número ou identificação..."
          className="flex-1"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<LayoutGrid className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhuma mesa cadastrada'}
            description={
              isFiltering
                ? 'Tente outros termos para encontrar a mesa.'
                : 'Crie sua primeira mesa para começar a gerenciar o salão.'
            }
            action={
              !isFiltering ? (
                <Link to="/admin/tables/new">
                  <Button>
                    <Plus className="w-4 h-4" />
                    Criar primeira mesa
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
                    Número
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Identificação
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Capacidade
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ativa
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((table: any) => {
                  const status = statusConfig[table.status] ?? statusConfig.available;
                  const isActive = table.status !== 'maintenance';

                  return (
                    <tr
                      key={table.id}
                      className="group hover:bg-muted/40 transition-colors duration-100"
                    >
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-foreground">
                          #{table.number}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">
                        {table.label || (
                          <span className="text-muted-foreground/40 italic text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {table.capacity ? (
                          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Users className="w-3.5 h-3.5" />
                            {table.capacity}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40 italic text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Toggle
                          checked={isActive}
                          onChange={() => handleToggleActive(table)}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                          <button
                            onClick={() => setQrTable({ id: table.id, number: table.number })}
                            className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            title="QR Code"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <Link to={`/admin/tables/${table.id}/edit`}>
                            <button
                              className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                              title="Editar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </Link>
                          <button
                            onClick={() => setDeleteTarget({ id: table.id, number: table.number })}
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
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} mesa{filtered.length !== 1 ? 's' : ''}
              {isFiltering && tables.length !== filtered.length && (
                <> de {tables.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      <Modal
        open={!!qrTable}
        onClose={() => setQrTable(null)}
        title={`QR Code — Mesa #${qrTable?.number}`}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="bg-white p-4 rounded-xl ring-1 ring-border">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(qrUrl)}`}
              alt={`QR Code Mesa ${qrTable?.number}`}
              className="w-64 h-64"
            />
          </div>
          <p className="text-sm text-muted-foreground text-center break-all">{qrUrl}</p>
          <Button onClick={handlePrintQr} className="w-full">
            <Printer className="w-4 h-4" />
            Imprimir
          </Button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir Mesa"
        message={`Tem certeza que deseja excluir a mesa #${deleteTarget?.number}? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={isDeleting}
      />
    </div>
  );
}
