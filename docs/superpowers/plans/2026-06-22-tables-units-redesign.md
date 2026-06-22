# Tables & Units Redesign — Verde Fresco Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the four admin screens (TableList, TableForm, UnitsList, UnitForm) to match the "Verde Fresco" ProductList/ProductForm design language — polished table layout, grouped FormCard sections, skeleton loaders, inline row actions — while preserving 100% of existing RTK Query hooks, mutations, react-hook-form + zod logic, and navigation.

**Architecture:** Each of the four files is rewritten in isolation; no shared helpers are needed. The design pattern is copied exactly from `apps/web/src/pages/admin/products/ProductList.tsx` and `ProductForm.tsx`, already established as the gold standard. No new dependencies, no new files.

**Tech Stack:** React 19, RTK Query (adminApi), react-hook-form + zod, Tailwind CSS v4 (token classes only), lucide-react, existing UI primitives (`PageHeader`, `FormCard`, `FormField`, `Badge`, `Button`, `EmptyState`, `ListPageSkeleton`, `FormPageSkeleton`, `ConfirmDialog`, `Modal`, `Toggle`, `Input`, `SearchInput`).

## Global Constraints

- NEVER use `var(--tenant-primary)`, `#FF6B35`, `#E55A2B`, or any `orange-` class — admin uses `primary` tokens (green `#16A34A`).
- NEVER hardcode hex colours — use Tailwind token classes exclusively (`bg-primary`, `text-primary`, `bg-primary/10`, etc.).
- Do NOT touch `FloorPlanEditor.tsx`.
- Preserve every RTK Query hook/mutation call, every zod schema, every default value, every camelCase field name, every submit/navigation path.
- Remove every unused import — build must pass `pnpm build` with zero TS/lint errors.
- No new npm packages.
- Files to modify: exactly four — `TableList.tsx`, `TableForm.tsx`, `UnitsList.tsx`, `UnitForm.tsx`.

---

## File Map

| File | Action | Responsibility after change |
|------|--------|-----------------------------|
| `apps/web/src/pages/admin/tables/TableList.tsx` | Rewrite | Polished table with search, status badges, QR modal, per-row actions, EmptyState, ListPageSkeleton |
| `apps/web/src/pages/admin/tables/TableForm.tsx` | Rewrite | FormCard-grouped form (number, label, capacity), footer save/cancel, FormPageSkeleton |
| `apps/web/src/pages/admin/units/UnitsList.tsx` | Rewrite | Inline `<table>` (drop `<Table>` generic), grouped columns, per-row actions, EmptyState, ListPageSkeleton |
| `apps/web/src/pages/admin/units/UnitForm.tsx` | Rewrite | FormCard sections (Dados, Horários), section headers with icon, FormPageSkeleton, footer save/cancel |

---

## Task 1 — Redesign TableList.tsx

**Files:**
- Modify: `apps/web/src/pages/admin/tables/TableList.tsx`

**Interfaces:**
- Consumes: `useGetTablesQuery`, `useDeleteTableMutation`, `useUpdateTableStatusMutation` from `@/api/adminApi`; `useAppSelector` from `@/store/hooks`
- Produces: default export `TableList` component (no API change)

### Design decisions

The table entity is ideal for a proper `<table>` (not a card grid): each mesa has a number, label, capacity, status, active-toggle, and 3 actions — 6 columns fit naturally. The ProductList pattern is the exact model: `rounded-2xl border border-border bg-card overflow-hidden shadow-sm`, thead with `bg-muted/30`, tbody `divide-y divide-border/60`, row `hover:bg-muted/40 group`, actions `opacity-0 group-hover:opacity-100`.

- [ ] **Step 1: Read current file to confirm exact import set**

Run: `cat -n apps/web/src/pages/admin/tables/TableList.tsx`  
(Already read in planning — confirms: `useGetTablesQuery`, `useDeleteTableMutation`, `useUpdateTableStatusMutation`, `useAppSelector`, `statusConfig`, `qrUrl`, `handlePrintQr`, `handleToggleActive`, `handleDelete`)

- [ ] **Step 2: Write the new TableList.tsx**

Replace the entire file content with:

```tsx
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
        description={tables.length > 0 ? `${tables.length} mesa${tables.length !== 1 ? 's' : ''} cadastrada${tables.length !== 1 ? 's' : ''}` : undefined}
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
```

- [ ] **Step 3: Verify no orange/tenant tokens leaked**

Run:
```bash
grep -E "#FF6B35|#E55A2B|orange-|tenant-primary" apps/web/src/pages/admin/tables/TableList.tsx
```
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/pages/admin/tables/TableList.tsx
git commit -m "feat(web): redesenhar TableList — Verde Fresco"
```

---

## Task 2 — Redesign TableForm.tsx

**Files:**
- Modify: `apps/web/src/pages/admin/tables/TableForm.tsx`

**Interfaces:**
- Consumes: `useGetTablesQuery`, `useCreateTableMutation`, `useUpdateTableMutation` from `@/api/adminApi`; zod schema `tableSchema`; `useNotify`
- Produces: default export `TableForm` (no API change)

### Design decisions

The form has 3 fields (number, label, capacity). Wrap in one `FormCard` with a section header (LayoutGrid icon + "Dados da Mesa"), footer with Cancel/Save. Replace `<div>` root with `space-y-5 animate-fade-in`. Remove redundant `<div>` wrapper around the form. `FormPageSkeleton` already used correctly.

- [ ] **Step 1: Write the new TableForm.tsx**

Replace the entire file content with:

```tsx
import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LayoutGrid } from 'lucide-react';
import {
  useGetTablesQuery,
  useCreateTableMutation,
  useUpdateTableMutation,
} from '@/api/adminApi';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { useNotify } from '@/hooks/useNotify';

const tableSchema = z.object({
  number: z.coerce
    .number({ invalid_type_error: 'Informe um número válido' })
    .min(1, 'O número da mesa deve ser no mínimo 1'),
  label: z.string().optional().default(''),
  capacity: z.coerce
    .number({ invalid_type_error: 'Informe um número válido' })
    .min(1, 'A capacidade deve ser no mínimo 1')
    .optional()
    .or(z.literal('')),
});

type TableFormData = z.infer<typeof tableSchema>;

export default function TableForm() {
  const notify = useNotify();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const { data: tables = [], isLoading: isLoadingTables } = useGetTablesQuery(
    undefined,
    { skip: !isEditing },
  );
  const table = isEditing ? tables.find((t: any) => t.id === id) : undefined;

  const [createTable, { isLoading: isCreating, error: createError }] = useCreateTableMutation();
  const [updateTable, { isLoading: isUpdating, error: updateError }] = useUpdateTableMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const { control, handleSubmit, reset } = useForm<TableFormData>({
    resolver: zodResolver(tableSchema),
    defaultValues: {
      number: '' as any,
      label: '',
      capacity: '' as any,
    },
  });

  useEffect(() => {
    if (table) {
      reset({
        number: table.number ?? '',
        label: table.label ?? '',
        capacity: table.capacity ?? '',
      });
    }
  }, [table, reset]);

  const onSubmit = async (data: TableFormData) => {
    const payload: any = {
      number: data.number,
      label: data.label || undefined,
      capacity: data.capacity || undefined,
    };

    try {
      if (isEditing) {
        await updateTable({ id: id!, data: payload }).unwrap();
      } else {
        await createTable(payload).unwrap();
      }
      notify.success(isEditing ? 'Mesa atualizada com sucesso!' : 'Mesa criada com sucesso!');
      navigate('/admin/tables');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao salvar mesa.');
    }
  };

  if (isEditing && isLoadingTables) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? `Editar Mesa #${table?.number ?? ''}` : 'Nova Mesa'}
        description={isEditing ? 'Atualize os dados da mesa.' : 'Preencha as informações para cadastrar uma nova mesa.'}
        backTo="/admin/tables"
      />

      {!!error && (
        <ErrorAlert message="Ocorreu um erro ao salvar a mesa. Tente novamente." />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <LayoutGrid className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Dados da mesa</h2>
              <p className="text-xs text-muted-foreground">Número, identificação e capacidade</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField control={control} name="number" label="Número da mesa" required>
              {(field) => (
                <Input
                  {...field}
                  type="number"
                  min={1}
                  placeholder="Ex: 1, 2, 3..."
                  autoFocus={!isEditing}
                />
              )}
            </FormField>

            <FormField control={control} name="capacity" label="Capacidade (lugares)">
              {(field) => (
                <Input
                  {...field}
                  type="number"
                  min={1}
                  placeholder="Ex: 4"
                />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField control={control} name="label" label="Identificação (opcional)">
                {(field) => (
                  <Input
                    {...field}
                    value={field.value ?? ''}
                    placeholder="Ex: Varanda, Área VIP, Terraço..."
                  />
                )}
              </FormField>
            </div>
          </div>
        </FormCard>

        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/tables')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEditing ? 'Salvar alterações' : 'Criar mesa'}
          </Button>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Verify no orange/tenant tokens**

Run:
```bash
grep -E "#FF6B35|#E55A2B|orange-|tenant-primary" apps/web/src/pages/admin/tables/TableForm.tsx
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/admin/tables/TableForm.tsx
git commit -m "feat(web): redesenhar TableForm — Verde Fresco"
```

---

## Task 3 — Redesign UnitsList.tsx

**Files:**
- Modify: `apps/web/src/pages/admin/units/UnitsList.tsx`

**Interfaces:**
- Consumes: `useGetUnitsQuery`, `useDeleteUnitMutation` from `@/api/adminApi`
- Produces: default export `UnitsList` (no API change)

### Design decisions

The current code uses the generic `<Table>` component with a columns-config object. For the ProductList model, we switch to an explicit `<table>` element — this gives us full control over hover groups, row actions opacity, and the footer count bar. The `<Table>` generic component, `Card`, and `Spinner` imports are dropped. `ListPageSkeleton` is added. The `Building2` icon replaces the generic table header. The `isHeadquarters` badge (info) is preserved in the name cell.

- [ ] **Step 1: Write the new UnitsList.tsx**

Replace the entire file content with:

```tsx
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
        description={units.length > 0 ? `${units.length} unidade${units.length !== 1 ? 's' : ''} cadastrada${units.length !== 1 ? 's' : ''}` : undefined}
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
```

- [ ] **Step 2: Verify no orange/tenant tokens**

Run:
```bash
grep -E "#FF6B35|#E55A2B|orange-|tenant-primary" apps/web/src/pages/admin/units/UnitsList.tsx
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/admin/units/UnitsList.tsx
git commit -m "feat(web): redesenhar UnitsList — Verde Fresco"
```

---

## Task 4 — Redesign UnitForm.tsx

**Files:**
- Modify: `apps/web/src/pages/admin/units/UnitForm.tsx`

**Interfaces:**
- Consumes: `useGetUnitQuery`, `useCreateUnitMutation`, `useUpdateUnitMutation`, `useGetTenantBySlugQuery` from `@/api/adminApi`; `useAppSelector`; `useNotify`; local `businessHours` state; `DAYS_OF_WEEK`, `DEFAULT_HOURS`
- Produces: default export `UnitForm` (no API/logic change)

### Design decisions

The current form wraps everything in a bare `<Card>` with a nested `<form>`. Replace with:
- Root: `space-y-5 animate-fade-in`
- Section 1 FormCard: "Dados da Unidade" (Building2 icon) — name, slug, address, phone, isActive toggle
- Section 2 FormCard: "Horário de Funcionamento" (Clock icon) — useCustomHours toggle + day rows
- Footer: `flex justify-end gap-2.5` with Cancel/Save outside the cards (matching ProductForm pattern)
- `FormPageSkeleton` replaces `<Spinner>` wrapper
- Drop: `Card`, `Spinner` imports (unused after rewrite)
- Keep: `Copy`, `Clock` icons, all business-hours logic intact

- [ ] **Step 1: Write the new UnitForm.tsx**

Replace the entire file content with:

```tsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Copy, Building2, Clock } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormField } from '@/components/ui/FormField';
import { FormCard } from '@/components/ui/FormCard';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { Button } from '@/components/ui/Button';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import {
  useGetUnitQuery,
  useCreateUnitMutation,
  useUpdateUnitMutation,
  useGetTenantBySlugQuery,
} from '@/api/adminApi';
import { useAppSelector } from '@/store/hooks';
import { useNotify } from '@/hooks/useNotify';

const schema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  slug: z.string().min(1, 'Slug obrigatório').regex(/^[a-z0-9-]+$/, 'Apenas letras minúsculas, números e hifens'),
  address: z.string().optional(),
  phone: z.string().optional(),
  isActive: z.boolean(),
});

type FormData = z.infer<typeof schema>;

interface BusinessHours {
  [day: string]: { open: boolean; openTime: string; closeTime: string };
}

const DAYS_OF_WEEK = [
  { key: 'monday', label: 'Segunda' },
  { key: 'tuesday', label: 'Terça' },
  { key: 'wednesday', label: 'Quarta' },
  { key: 'thursday', label: 'Quinta' },
  { key: 'friday', label: 'Sexta' },
  { key: 'saturday', label: 'Sábado' },
  { key: 'sunday', label: 'Domingo' },
];

const DEFAULT_HOURS: BusinessHours = {
  monday: { open: true, openTime: '08:00', closeTime: '22:00' },
  tuesday: { open: true, openTime: '08:00', closeTime: '22:00' },
  wednesday: { open: true, openTime: '08:00', closeTime: '22:00' },
  thursday: { open: true, openTime: '08:00', closeTime: '22:00' },
  friday: { open: true, openTime: '08:00', closeTime: '23:00' },
  saturday: { open: true, openTime: '09:00', closeTime: '23:00' },
  sunday: { open: true, openTime: '09:00', closeTime: '21:00' },
};

export default function UnitForm() {
  const notify = useNotify();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;
  const tenantSlug = useAppSelector((s) => s.adminAuth.tenantSlug);

  const { data: unit, isLoading: loadingUnit } = useGetUnitQuery(id!, { skip: !id });
  const { data: tenant } = useGetTenantBySlugQuery(tenantSlug!, { skip: !tenantSlug });
  const [createUnit, { isLoading: creating, error: createError }] = useCreateUnitMutation();
  const [updateUnit, { isLoading: updating, error: updateError }] = useUpdateUnitMutation();

  const { control, handleSubmit, reset, setValue, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', slug: '', address: '', phone: '', isActive: true },
  });

  const [businessHours, setBusinessHours] = useState<BusinessHours>(DEFAULT_HOURS);
  const [useCustomHours, setUseCustomHours] = useState(false);

  const nameValue = watch('name');

  useEffect(() => {
    if (unit) {
      reset({
        name: unit.name,
        slug: unit.slug,
        address: unit.address || '',
        phone: unit.phone || '',
        isActive: unit.isActive,
      });
      if (unit.businessHours && Object.keys(unit.businessHours).length > 0) {
        setBusinessHours({ ...DEFAULT_HOURS, ...unit.businessHours });
        setUseCustomHours(true);
      }
    }
  }, [unit, reset]);

  useEffect(() => {
    if (!isEditing && nameValue) {
      const slug = nameValue
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setValue('slug', slug);
    }
  }, [nameValue, isEditing, setValue]);

  const apiError = createError || updateError;
  const errorMessage = apiError
    ? (apiError as any)?.data?.message
      ? Array.isArray((apiError as any).data.message)
        ? (apiError as any).data.message.join(', ')
        : (apiError as any).data.message
      : 'Erro ao salvar unidade'
    : null;

  const copyFromTenant = () => {
    if (tenant?.businessHours) {
      setBusinessHours({ ...DEFAULT_HOURS, ...tenant.businessHours });
      setUseCustomHours(true);
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        businessHours: useCustomHours ? businessHours : null,
      };
      if (isEditing) {
        await updateUnit({ id: id!, data: payload }).unwrap();
      } else {
        await createUnit(payload).unwrap();
      }
      notify.success(isEditing ? 'Unidade atualizada com sucesso!' : 'Unidade criada com sucesso!');
      navigate('/admin/units');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao salvar unidade.');
    }
  };

  if (isEditing && loadingUnit) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar Unidade' : 'Nova Unidade'}
        description={
          isEditing
            ? 'Atualize os dados desta unidade.'
            : 'Preencha as informações para cadastrar uma nova unidade.'
        }
        backTo="/admin/units"
      />

      {errorMessage && <ErrorAlert message={errorMessage} />}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Section 1: Dados da Unidade ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Dados da unidade</h2>
              <p className="text-xs text-muted-foreground">Nome, slug, endereço e status</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <FormField control={control} name="name" label="Nome da unidade" required>
                {(field) => (
                  <Input
                    {...field}
                    placeholder="Ex: Unidade Centro"
                    autoFocus={!isEditing}
                  />
                )}
              </FormField>
            </div>

            <FormField control={control} name="slug" label="Slug" required>
              {(field) => (
                <Input {...field} placeholder="Ex: centro" />
              )}
            </FormField>

            <FormField control={control} name="phone" label="Telefone">
              {(field) => (
                <Input {...field} placeholder="(11) 99999-0000" />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField control={control} name="address" label="Endereço">
                {(field) => (
                  <Input {...field} placeholder="Rua, número — Cidade" />
                )}
              </FormField>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border/60">
            <div>
              <p className="text-sm font-medium text-foreground">Unidade ativa</p>
              <p className="text-xs text-muted-foreground">Visível no sistema</p>
            </div>
            <FormField control={control} name="isActive" label="">
              {(field) => <Toggle checked={field.value} onChange={field.onChange} />}
            </FormField>
          </div>
        </FormCard>

        {/* ── Section 2: Horário de Funcionamento ── */}
        <FormCard>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Clock className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Horário de funcionamento</h2>
                <p className="text-xs text-muted-foreground">Defina horários específicos para esta unidade</p>
              </div>
            </div>
            <Toggle checked={useCustomHours} onChange={setUseCustomHours} />
          </div>

          {!useCustomHours && (
            <p className="text-xs text-muted-foreground">
              Usando horário do tenant principal.
            </p>
          )}

          {useCustomHours && (
            <>
              <button
                type="button"
                onClick={copyFromTenant}
                className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:text-primary-dark transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar do tenant principal
              </button>

              <div className="space-y-2">
                {DAYS_OF_WEEK.map((day) => {
                  const h = businessHours[day.key] || { open: false, openTime: '08:00', closeTime: '22:00' };
                  return (
                    <div key={day.key} className="flex items-center gap-3">
                      <Toggle
                        checked={h.open}
                        onChange={(checked) =>
                          setBusinessHours((prev) => ({
                            ...prev,
                            [day.key]: { ...prev[day.key], open: checked },
                          }))
                        }
                      />
                      <span className="text-xs font-medium text-foreground w-16 flex-shrink-0">
                        {day.label}
                      </span>
                      {h.open ? (
                        <>
                          <input
                            type="time"
                            value={h.openTime}
                            onChange={(e) =>
                              setBusinessHours((prev) => ({
                                ...prev,
                                [day.key]: { ...prev[day.key], openTime: e.target.value },
                              }))
                            }
                            className="px-2 py-1 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                          <span className="text-xs text-muted-foreground">até</span>
                          <input
                            type="time"
                            value={h.closeTime}
                            onChange={(e) =>
                              setBusinessHours((prev) => ({
                                ...prev,
                                [day.key]: { ...prev[day.key], closeTime: e.target.value },
                              }))
                            }
                            className="px-2 py-1 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                          />
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">Fechado</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </FormCard>

        {/* ── Footer actions ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/units')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={creating || updating}>
            {isEditing ? 'Salvar alterações' : 'Criar unidade'}
          </Button>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Verify no orange/tenant tokens**

Run:
```bash
grep -E "#FF6B35|#E55A2B|orange-|tenant-primary" apps/web/src/pages/admin/units/UnitForm.tsx
```
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/admin/units/UnitForm.tsx
git commit -m "feat(web): redesenhar UnitForm — Verde Fresco"
```

---

## Task 5 — Build Validation & Combined Commit + Report

**Files:**
- No new file changes
- Write: `/Users/mesquitadev/Projetos/MaisTech/menufacil/.superpowers/sdd/tables-units-report.md`

**Interfaces:**
- Consumes: all four rewritten files
- Produces: passing build, clean grep, report file, final combined git commit

- [ ] **Step 1: Run build**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web && pnpm build
```
Expected: exits 0, no TypeScript errors, no unused import warnings.

- [ ] **Step 2: If build fails — diagnose and fix**

Common causes:
- Unused import left in a file → remove it
- TypeScript: `any` implicit → add `: any` annotation
- `Button` `size="icon"` variant missing → use `size="sm"` instead
- Missing `required` prop on FormField where zod needs it → check schema alignment
Fix the specific file, re-run build.

- [ ] **Step 3: Run grep audit**

```bash
grep -rnE "#FF6B35|#E55A2B|orange-|tenant-primary" \
  apps/web/src/pages/admin/tables/TableList.tsx \
  apps/web/src/pages/admin/tables/TableForm.tsx \
  apps/web/src/pages/admin/units/UnitsList.tsx \
  apps/web/src/pages/admin/units/UnitForm.tsx
```
Expected: empty output. If any line appears, fix it.

- [ ] **Step 4: Squash into one final commit (or add an integration commit)**

If all 4 individual task commits were already done, create a fixup/tag commit:

```bash
git add apps/web/src/pages/admin/tables/TableList.tsx \
        apps/web/src/pages/admin/tables/TableForm.tsx \
        apps/web/src/pages/admin/units/UnitsList.tsx \
        apps/web/src/pages/admin/units/UnitForm.tsx
git commit -m "feat(web): redesenhar Mesas e Unidades — Verde Fresco"
```

(If individual commits already exist, skip this step — the spec commit message was the final one; run `git log --oneline -5` to verify.)

- [ ] **Step 5: Write the report file**

Create `/Users/mesquitadev/Projetos/MaisTech/menufacil/.superpowers/sdd/tables-units-report.md` with:

```markdown
# Tables & Units Redesign — Verde Fresco Report

**Status:** COMPLETE  
**Commit:** <SHA> feat(web): redesenhar Mesas e Unidades — Verde Fresco  
**Build:** pnpm build → exit 0, 0 TS errors  
**Grep audit:** empty (no orange/tenant-primary tokens)  
**Concerns:** none

## Changes
- TableList: inline `<table>`, group-hover row actions, ListPageSkeleton, footer count, EmptyState with filter-clear action
- TableForm: FormCard with section header (LayoutGrid icon), 2-col grid (number/capacity), full-width label, footer save/cancel outside card, FormPageSkeleton
- UnitsList: dropped generic `<Table>` + `<Card>` + `<Spinner>` → inline `<table>`, row icon cells, slug mono badge, ListPageSkeleton, footer count
- UnitForm: 2 FormCard sections (Building2 "Dados" + Clock "Horário"), footer save/cancel outside cards, FormPageSkeleton replaces Spinner div
- All logic preserved: RTK Query hooks, zod schemas, businessHours state, slug auto-generation, navigate paths
```

Fill in the actual commit SHA before writing.

---

## Self-Review Checklist

After writing the plan, verifying coverage:

**Spec requirements → tasks:**
- [x] TableList redesign → Task 1
- [x] TableForm redesign → Task 2
- [x] UnitsList redesign → Task 3
- [x] UnitForm redesign → Task 4
- [x] `pnpm build` validation → Task 5 Step 1-2
- [x] grep audit → Task 5 Step 3
- [x] git commit with exact message → Task 5 Step 4
- [x] report file at `.superpowers/sdd/tables-units-report.md` → Task 5 Step 5
- [x] FloorPlanEditor NOT touched → not referenced anywhere in plan
- [x] No `var(--tenant-primary)` / `#FF6B35` / `orange-` → constraint on every task + grep in Task 5

**Placeholder scan:** No TBD/TODO — all code is complete and explicit.

**Type consistency:** `tableSchema`, `TableFormData`, `FormData`, `BusinessHours`, `statusConfig` — all defined once per file, no cross-file name conflicts.
