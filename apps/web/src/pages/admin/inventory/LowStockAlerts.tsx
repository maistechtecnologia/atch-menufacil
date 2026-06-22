import { useNavigate } from 'react-router-dom';
import { AlertTriangle, TrendingDown, ShoppingCart, Package } from 'lucide-react';
import { useGetReorderSuggestionsQuery } from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';

export default function LowStockAlerts() {
  const navigate = useNavigate();
  const { data: suggestions = [], isLoading } = useGetReorderSuggestionsQuery();

  if (isLoading) return <ListPageSkeleton />;

  const criticalCount = suggestions.filter((s) => s.currentStock === 0).length;
  const totalCost = suggestions.reduce((sum, s) => sum + s.estimatedCost, 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Alertas de estoque baixo"
        description={
          suggestions.length > 0
            ? `${suggestions.length} item${suggestions.length !== 1 ? 'ns' : ''} abaixo do estoque mínimo`
            : undefined
        }
        backTo="/admin/inventory"
      />

      {suggestions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="Tudo abastecido!"
            description="Nenhum item está abaixo do estoque mínimo. Continue assim!"
          />
        </div>
      ) : (
        <>
          {/* Summary strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border bg-card shadow-sm px-5 py-4 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-red-500/10 flex-shrink-0">
                <AlertTriangle className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Itens zerados</p>
                <p className="text-lg font-bold text-foreground tabular-nums">
                  {criticalCount}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-sm px-5 py-4 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 flex-shrink-0">
                <TrendingDown className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Estoque baixo</p>
                <p className="text-lg font-bold text-foreground tabular-nums">
                  {suggestions.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card shadow-sm px-5 py-4 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-500/10 flex-shrink-0">
                <ShoppingCart className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Custo de reposição</p>
                <p className="text-lg font-bold text-foreground tabular-nums">
                  {formatPrice(totalCost)}
                </p>
              </div>
            </div>
          </div>

          {/* Suggestions table */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-border bg-muted/20">
              <h2 className="text-sm font-semibold text-foreground">
                Sugestões de reposição
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/10">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Item
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Atual
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Mínimo
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Déficit
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Consumo/dia
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Sugestão (7d)
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Custo est.
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {suggestions.map((item) => {
                    const isOut = item.currentStock === 0;
                    return (
                      <tr
                        key={item.id}
                        className="group hover:bg-muted/40 transition-colors duration-100 cursor-pointer"
                        onClick={() => navigate(`/admin/inventory/${item.id}`)}
                      >
                        {/* Item name + meta */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={cn(
                                'w-2 h-2 rounded-full flex-shrink-0',
                                isOut ? 'bg-red-500' : 'bg-amber-400',
                              )}
                            />
                            <div>
                              <p className="font-medium text-foreground leading-snug">
                                {item.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.sku ? `${item.sku} · ` : ''}
                                {item.category || 'Sem categoria'}
                                {item.supplier ? ` · ${item.supplier}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Current stock */}
                        <td className="px-4 py-3.5 text-center">
                          <Badge variant={isOut ? 'danger' : 'warning'}>
                            {item.currentStock} {item.unit}
                          </Badge>
                        </td>

                        {/* Min stock */}
                        <td className="px-4 py-3.5 text-center text-sm text-muted-foreground tabular-nums">
                          {item.minStock} {item.unit}
                        </td>

                        {/* Deficit */}
                        <td className="px-4 py-3.5 text-center">
                          <span className="text-sm font-semibold text-red-600 tabular-nums">
                            -{item.deficit} {item.unit}
                          </span>
                        </td>

                        {/* Avg daily consumption */}
                        <td className="px-4 py-3.5 text-center text-sm text-muted-foreground tabular-nums">
                          {item.avgDailyConsumption} {item.unit}
                        </td>

                        {/* Suggested reorder */}
                        <td className="px-4 py-3.5 text-center">
                          <span className="text-sm font-semibold text-primary tabular-nums">
                            {item.suggestedReorder} {item.unit}
                          </span>
                        </td>

                        {/* Estimated cost */}
                        <td className="px-4 py-3.5 text-right text-sm text-foreground tabular-nums">
                          {formatPrice(item.estimatedCost)}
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
                {suggestions.length} item{suggestions.length !== 1 ? 'ns' : ''} abaixo do mínimo
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
