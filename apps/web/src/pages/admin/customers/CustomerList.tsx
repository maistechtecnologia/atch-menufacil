import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Users,
  Eye,
  Phone,
  Mail,
  Star,
  X,
} from 'lucide-react';
import {
  useGetCustomersQuery,
  useCreateCustomerMutation,
} from '@/api/adminApi';
import { SearchInput } from '@/components/ui/SearchInput';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatPhone } from '@/utils/formatPhone';
import { useNotify } from '@/hooks/useNotify';

export default function CustomerList() {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const notify = useNotify();
  const { data: customers = [], isLoading } = useGetCustomersQuery();
  const [createCustomer, { isLoading: isCreating }] = useCreateCustomerMutation();

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const term = search.toLowerCase();
    return customers.filter(
      (c: any) =>
        c.name?.toLowerCase().includes(term) ||
        c.phone?.includes(term) ||
        c.email?.toLowerCase().includes(term),
    );
  }, [customers, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;

    try {
      await createCustomer({
        name: newName.trim(),
        phone: newPhone.trim(),
        ...(newEmail.trim() ? { email: newEmail.trim() } : {}),
      }).unwrap();

      notify.success('Cliente cadastrado com sucesso!');
      setShowModal(false);
      setNewName('');
      setNewPhone('');
      setNewEmail('');
    } catch {
      notify.error('Erro ao cadastrar cliente.');
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  const isFiltering = !!search.trim();

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <PageHeader
        title="Clientes"
        description={
          customers.length > 0
            ? `${customers.length} cliente${customers.length !== 1 ? 's' : ''} cadastrado${customers.length !== 1 ? 's' : ''}`
            : undefined
        }
        actions={
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4" />
            Novo cliente
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nome, telefone ou e-mail..."
          className="flex-1"
        />
        {isFiltering && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearch('')}
            className="sm:w-auto"
          >
            <X className="w-3.5 h-3.5" />
            Limpar
          </Button>
        )}
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title={isFiltering ? 'Nenhum resultado' : 'Nenhum cliente cadastrado'}
            description={
              isFiltering
                ? 'Tente outros termos ou limpe a busca para ver todos os clientes.'
                : 'Comece cadastrando seu primeiro cliente para acompanhar pedidos e fidelidade.'
            }
            action={
              !isFiltering ? (
                <Button onClick={() => setShowModal(true)}>
                  <Plus className="w-4 h-4" />
                  Cadastrar primeiro cliente
                </Button>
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
                    Cliente
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">
                    Contato
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                    Pontos
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">
                    Cadastro
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((customer: any) => (
                  <CustomerRow key={customer.id} customer={customer} />
                ))}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {filtered.length} cliente{filtered.length !== 1 ? 's' : ''}
              {isFiltering && customers.length !== filtered.length && (
                <> de {customers.length} total</>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Create Customer Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Novo Cliente">
        <form onSubmit={handleCreate} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Preencha os dados básicos. O cliente também pode criar sua conta pelo app.
          </p>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">
              Nome <span className="text-destructive">*</span>
            </label>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome do cliente"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">
              Telefone <span className="text-destructive">*</span>
            </label>
            <Input
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="(00) 00000-0000"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">E-mail</label>
            <Input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="email@exemplo.com"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowModal(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={isCreating}
              disabled={!newName.trim() || !newPhone.trim()}
            >
              <Plus className="w-4 h-4" />
              Cadastrar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

interface CustomerRowProps {
  customer: any;
}

function CustomerRow({ customer }: CustomerRowProps) {
  const initials = (customer.name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  return (
    <tr className="group hover:bg-muted/40 transition-colors duration-100">
      {/* Name + avatar */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-primary select-none">
            {initials || <Users className="w-3.5 h-3.5" />}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-foreground leading-snug truncate">
              {customer.name}
            </p>
            {/* Mobile: show phone below name */}
            <p className="text-xs text-muted-foreground sm:hidden">
              {customer.phone ? formatPhone(customer.phone) : customer.email || '—'}
            </p>
          </div>
        </div>
      </td>

      {/* Contact */}
      <td className="px-4 py-3.5 hidden sm:table-cell">
        <div className="space-y-0.5">
          {customer.phone && (
            <div className="flex items-center gap-1.5 text-sm text-foreground">
              <Phone className="w-3 h-3 text-muted-foreground/60 flex-shrink-0" />
              {formatPhone(customer.phone)}
            </div>
          )}
          {customer.email && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="w-3 h-3 flex-shrink-0" />
              <span className="truncate max-w-[180px]">{customer.email}</span>
            </div>
          )}
        </div>
      </td>

      {/* Loyalty points */}
      <td className="px-4 py-3.5 hidden md:table-cell">
        {(customer.loyaltyPoints ?? 0) > 0 ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700">
            <Star className="w-3 h-3" />
            {customer.loyaltyPoints} pts
          </span>
        ) : (
          <span className="text-xs text-muted-foreground/50">—</span>
        )}
      </td>

      {/* Created at */}
      <td className="px-4 py-3.5 text-sm text-muted-foreground hidden lg:table-cell">
        {customer.createdAt
          ? new Date(customer.createdAt).toLocaleDateString('pt-BR')
          : '—'}
      </td>

      {/* Actions */}
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-100">
          <Link to={`/admin/customers/${customer.id}`}>
            <button
              className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
              title="Ver detalhes"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </Link>
        </div>
      </td>
    </tr>
  );
}
