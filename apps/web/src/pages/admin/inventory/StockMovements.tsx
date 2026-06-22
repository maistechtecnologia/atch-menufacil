import { useState, useMemo } from 'react';
import { ArrowDownCircle, ArrowUpCircle, RefreshCw, Sliders, Package } from 'lucide-react';
import { useGetStockMovementsQuery } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';

type MovementType = 'entry' | 'exit' | 'adjustment' | 'production';

const TYPE_CONFIG: Record<
  MovementType,
  {
    label: string;
    badgeVariant: 'success' | 'danger' | 'info' | 'warning';
    icon: typeof ArrowDownCircle;
    sign: string;
  }
> = {
  entry: {
    label: 'Entrada',
    badgeVariant: 'success',
    icon: ArrowDownCircle,
    sign: '+',
  },
  exit: {
    label: 'Saída',
    badgeVariant: 'danger',
    icon: ArrowUpCircle,
    sign: '-',
  },
  adjustment: {
    label: 'Ajuste',
    badgeVariant: 'info',
    icon: Sliders,
    sign: '=',
  },
  production: {
    label: 'Produção',
    badgeVariant: 'warning',
    icon: RefreshCw,
    sign: '-',
  },
};

export default function StockMovements() {
  const { data: movements = [], isLoading } = useGetStockMovementsQuery();
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return movements.filter((mov: any) => {
      if (typeFilter && mov.type !== typeFilter) return false;
      if (
        search &&
        !mov.item?.name?.toLowerCase().includes(search.toLowerCase())
      )
        return false;
      return true;
    });
  }, [movements, typeFilter, search]);

  const isFiltering = !!(typeFilter || search);

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Movimentações de estoque"
        description={
          movements.length > 0
            ? `${movements.length} movimentação${movements.length !== 1 ? 'ões' : ''} registrada${movements.length !== 1 ? 's' : ''}`
            : undefined
        }
        backTo="/admin/inventory"
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por insumo..."
          className="flex-1"
        />
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="sm:w-48"
        >
          <option value="">Todos os tipos</option>
          <option value="entry">Entrada</option>
          <option value="exit">Saída</option>
          <option value="adjustment">Ajuste</option>
          <option value="production">Produção</option>
        </Select>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title={
              isFiltering
                ? 'Nenhuma movimentação encontrada'
                : 'Nenhuma movimentação registrada'
            }
            description={
              isFiltering
                ? 'Tente outros filtros para ver as movimentações.'
                : 'As entradas, saídas e ajustes de estoque aparecem aqui.'
            }
            action={
              isFiltering ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('');
                  }}
                  className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  Limpar filtros
                </button>
              ) : undefined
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
                    Data
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Insumo
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Quantidade
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Custo unit.
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Motivo
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((mov: any) => {
                  const config =
                    TYPE_CONFIG[mov.type as MovementType] ?? TYPE_CONFIG.entry;
                  const Icon = config.icon;
                  return (
                    <tr
                      key={mov.id}
                      className="hover:bg-muted/40 transition-colors duration-100"
                    >
                      {/* Date */}
                      <td className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {new Date(mov.createdAt).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: 'America/Sao_Paulo',
                        })}
                      </td>

                      {/* Item name */}
                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {mov.item?.name || (
                          <span className="text-muted-foreground/40 italic text-xs">
                            —
                          </span>
                        )}
                      </td>

                      {/* Type badge */}
                      <td className="px-4 py-3.5">
                        <Badge variant={config.badgeVariant}>
                          <Icon className="w-3 h-3" />
                          {config.label}
                        </Badge>
                      </td>

                      {/* Quantity */}
                      <td
                        className={cn(
                          'px-4 py-3.5 text-right font-semibold tabular-nums text-sm',
                          mov.type === 'entry'
                            ? 'text-emerald-600'
                            : mov.type === 'adjustment'
                              ? 'text-blue-600'
                              : 'text-red-500',
                        )}
                      >
                        {config.sign}
                        {Number(mov.quantity).toFixed(1)}{' '}
                        <span className="font-normal text-muted-foreground text-xs">
                          {mov.item?.unit || ''}
                        </span>
                      </td>

                      {/* Unit cost */}
                      <td className="px-4 py-3.5 text-right text-muted-foreground tabular-nums">
                        {mov.unitCost ? formatPrice(mov.unitCost) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </td>

                      {/* Reason */}
                      <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-[180px] truncate">
                        {mov.reason || mov.reference || (
                          <span className="text-muted-foreground/40 italic">Sem motivo</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} movimentação{filtered.length !== 1 ? 'ões' : ''}
              {isFiltering && movements.length !== filtered.length && (
                <> de {movements.length} total</>
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
