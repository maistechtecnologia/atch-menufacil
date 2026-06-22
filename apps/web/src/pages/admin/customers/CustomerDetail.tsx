import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  User,
  Phone,
  Mail,
  Star,
  Calendar,
  MapPin,
  ShoppingBag,
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  Receipt,
} from 'lucide-react';
import {
  useGetCustomerQuery,
  useGetCustomerWalletQuery,
  useAddWalletCreditMutation,
} from '@/api/adminApi';
import { useNotify } from '@/hooks/useNotify';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DetailPageSkeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/utils/formatPrice';
import { formatPhone } from '@/utils/formatPhone';
import { cn } from '@/utils/cn';

const ORDER_STATUS_LABELS: Record<
  string,
  { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  pending: { label: 'Pendente', variant: 'warning' },
  confirmed: { label: 'Confirmado', variant: 'info' },
  preparing: { label: 'Preparando', variant: 'info' },
  ready: { label: 'Pronto', variant: 'success' },
  out_for_delivery: { label: 'Em Entrega', variant: 'default' },
  delivered: { label: 'Entregue', variant: 'success' },
  cancelled: { label: 'Cancelado', variant: 'danger' },
};

export default function CustomerDetail() {
  const notify = useNotify();
  const { id } = useParams<{ id: string }>();
  const { data: customer, isLoading } = useGetCustomerQuery(id!);
  const { data: walletInfo } = useGetCustomerWalletQuery(id!, { skip: !id });
  const [addCredit, { isLoading: isAddingCredit }] = useAddWalletCreditMutation();

  const [creditAmount, setCreditAmount] = useState('');
  const [creditDescription, setCreditDescription] = useState('');
  const [showCreditForm, setShowCreditForm] = useState(false);

  const handleAddCredit = async () => {
    if (!creditAmount || !creditDescription || !id) return;
    try {
      await addCredit({
        customerId: id,
        amount: Number(creditAmount),
        description: creditDescription,
      }).unwrap();
      setCreditAmount('');
      setCreditDescription('');
      setShowCreditForm(false);
      notify.success('Crédito adicionado com sucesso!');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao adicionar crédito.');
    }
  };

  if (isLoading || !customer) return <DetailPageSkeleton />;

  const initials = (customer.name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  const totalOrders = customer.orders?.length ?? 0;
  const totalSpent = customer.orders?.reduce(
    (sum: number, o: any) => sum + (Number(o.total) || 0),
    0,
  ) ?? 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <PageHeader
        title={customer.name || 'Cliente'}
        description="Detalhes do cliente, pedidos e carteira"
        backTo="/admin/customers"
      />

      {/* Metric strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground mb-1">Pedidos</p>
          <p className="text-2xl font-bold text-foreground tabular-nums">{totalOrders}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground mb-1">Total gasto</p>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {formatPrice(totalSpent)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground mb-1">Pontos</p>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {customer.loyaltyPoints ?? 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Identity card */}
          <Card>
            <div className="p-6">
              {/* Avatar + name */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-lg font-bold text-primary select-none">
                  {initials || <User className="w-6 h-6" />}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-foreground leading-snug truncate">
                    {customer.name}
                  </h2>
                  <p className="text-sm text-muted-foreground">Cliente</p>
                </div>
              </div>

              {/* Contact details */}
              <div className="space-y-3">
                {customer.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm text-foreground">
                      {formatPhone(customer.phone)}
                    </span>
                  </div>
                )}

                {customer.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm text-foreground truncate">{customer.email}</span>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Star className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <span className="text-sm text-foreground">
                    <span className="font-semibold">{customer.loyaltyPoints || 0}</span>{' '}
                    pontos de fidelidade
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">
                    Cliente desde{' '}
                    {customer.createdAt
                      ? new Date(customer.createdAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Wallet */}
          <Card>
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold text-foreground">Carteira Digital</h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowCreditForm(!showCreditForm)}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Crédito
                </Button>
              </div>

              {/* Balance display */}
              <div className="bg-primary/5 rounded-xl px-4 py-3 mb-4 border border-primary/10">
                <p className="text-xs font-medium text-muted-foreground mb-0.5">Saldo</p>
                <p className="text-xl font-bold text-primary tabular-nums">
                  {formatPrice(walletInfo?.balance ?? 0)}
                </p>
              </div>

              {/* Add credit form */}
              {showCreditForm && (
                <div className="space-y-2.5 mb-4 p-4 bg-muted/50 rounded-xl border border-border">
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Valor (R$)"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                  />
                  <Input
                    placeholder="Descrição (ex: Bonificação)"
                    value={creditDescription}
                    onChange={(e) => setCreditDescription(e.target.value)}
                  />
                  <div className="flex gap-2 pt-0.5">
                    <Button
                      size="sm"
                      onClick={handleAddCredit}
                      loading={isAddingCredit}
                      disabled={!creditAmount || !creditDescription}
                    >
                      Adicionar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowCreditForm(false)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}

              {/* Transactions */}
              {walletInfo?.transactions && walletInfo.transactions.length > 0 ? (
                <div className="divide-y divide-border/60">
                  {walletInfo.transactions.slice(0, 5).map((tx: any) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between py-2.5 first:pt-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0',
                            tx.type === 'credit'
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : 'bg-red-500/10 text-red-600',
                          )}
                        >
                          {tx.type === 'credit' ? (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-foreground truncate">{tx.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.createdAt).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'text-sm font-semibold tabular-nums flex-shrink-0 ml-2',
                          tx.type === 'credit' ? 'text-emerald-600' : 'text-red-600',
                        )}
                      >
                        {tx.type === 'credit' ? '+' : '-'}
                        {formatPrice(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-3">
                  Nenhuma transação
                </p>
              )}
            </div>
          </Card>

          {/* Addresses */}
          <Card>
            <div className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Endereços</h2>
              </div>

              {customer.addresses && customer.addresses.length > 0 ? (
                <div className="space-y-2.5">
                  {customer.addresses.map((addr: any, idx: number) => (
                    <div
                      key={addr.id || idx}
                      className="bg-muted/50 rounded-xl p-3.5 text-sm border border-border/50"
                    >
                      <p className="font-medium text-foreground leading-snug">
                        {addr.street}
                        {addr.number ? `, ${addr.number}` : ''}
                      </p>
                      {addr.complement && (
                        <p className="text-muted-foreground text-xs mt-0.5">{addr.complement}</p>
                      )}
                      <p className="text-muted-foreground text-xs">
                        {addr.neighborhood}
                        {addr.city ? ` — ${addr.city}` : ''}
                      </p>
                      {addr.zipCode && (
                        <p className="text-muted-foreground text-xs mt-1">CEP: {addr.zipCode}</p>
                      )}
                      {addr.label && (
                        <Badge variant="secondary" className="mt-2">
                          {addr.label}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-3">
                  Nenhum endereço cadastrado
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column — Orders */}
        <div className="lg:col-span-2">
          <Card>
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <ShoppingBag className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground">Pedidos Recentes</h2>
              </div>

              {customer.orders && customer.orders.length > 0 ? (
                <div className="overflow-x-auto -mx-6">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-y border-border bg-muted/30">
                        <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Pedido
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">
                          Data
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                          Itens
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Total
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {customer.orders.map((order: any) => {
                        const statusInfo =
                          ORDER_STATUS_LABELS[order.status] || ORDER_STATUS_LABELS.pending;

                        return (
                          <tr
                            key={order.id}
                            className="hover:bg-muted/40 transition-colors duration-100"
                          >
                            <td className="px-6 py-3.5">
                              <Link
                                to={`/admin/orders/${order.id}`}
                                className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline underline-offset-2 text-sm"
                              >
                                <Receipt className="w-3.5 h-3.5 flex-shrink-0" />
                                #{order.orderNumber}
                              </Link>
                            </td>
                            <td className="px-4 py-3.5 text-sm text-muted-foreground hidden sm:table-cell">
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleDateString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: '2-digit',
                                  })
                                : '—'}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-muted-foreground hidden md:table-cell">
                              {order.items?.length ?? 0}{' '}
                              {(order.items?.length ?? 0) === 1 ? 'item' : 'itens'}
                            </td>
                            <td className="px-4 py-3.5 text-sm font-semibold text-foreground tabular-nums">
                              {formatPrice(order.total || 0)}
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-10">
                  <ShoppingBag className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Nenhum pedido registrado para este cliente
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
