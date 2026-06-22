import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Package, BarChart3, Tag } from 'lucide-react';
import {
  useGetInventoryItemQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
} from '@/api/adminApi';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { useNotify } from '@/hooks/useNotify';

const schema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  description: z.string().optional(),
  sku: z.string().optional(),
  unit: z.string().min(1),
  currentStock: z.coerce.number().min(0).optional(),
  minStock: z.coerce.number().min(0).optional(),
  costPrice: z.coerce.number().min(0).optional(),
  category: z.string().optional(),
  supplier: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function InventoryForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: item, isLoading } = useGetInventoryItemQuery(id!, { skip: !id });
  const [createItem, { isLoading: creating, error: createError }] =
    useCreateInventoryItemMutation();
  const [updateItem, { isLoading: updating, error: updateError }] =
    useUpdateInventoryItemMutation();

  const isSaving = creating || updating;
  const error = createError || updateError;

  const { control, handleSubmit, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      sku: '',
      unit: 'un',
      currentStock: 0,
      minStock: 0,
      costPrice: 0,
      category: '',
      supplier: '',
    },
  });

  useEffect(() => {
    if (item) {
      reset({
        name: item.name,
        description: item.description || '',
        sku: item.sku || '',
        unit: item.unit,
        currentStock: Number(item.currentStock),
        minStock: Number(item.minStock),
        costPrice: Number(item.costPrice),
        category: item.category || '',
        supplier: item.supplier || '',
      });
    }
  }, [item, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      if (isEditing) {
        await updateItem({ id: id!, data }).unwrap();
        notify.success('Insumo atualizado com sucesso!');
      } else {
        await createItem(data).unwrap();
        notify.success('Insumo criado com sucesso!');
      }
      navigate('/admin/inventory');
    } catch {
      notify.error('Erro ao salvar o insumo.');
    }
  };

  if (isEditing && isLoading) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar insumo' : 'Novo insumo'}
        description={
          isEditing
            ? 'Atualize as informações do insumo.'
            : 'Preencha as informações para cadastrar um novo insumo no estoque.'
        }
        backTo="/admin/inventory"
      />

      {!!error && (
        <ErrorAlert message="Ocorreu um erro ao salvar o insumo. Tente novamente." />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Section 1: Identificação ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Package className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">
                Identificação
              </h2>
              <p className="text-xs text-muted-foreground">
                Nome, código e descrição do insumo
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <FormField control={control} name="name" label="Nome do insumo" required>
                {(field) => (
                  <Input
                    {...field}
                    placeholder="Ex: Mussarela fatiada, Farinha de trigo..."
                    autoFocus={!isEditing}
                  />
                )}
              </FormField>
            </div>

            <FormField control={control} name="sku" label="Código (SKU)">
              {(field) => <Input {...field} placeholder="Ex: MUS-001" />}
            </FormField>

            <FormField control={control} name="description" label="Descrição">
              {(field) => (
                <Input {...field} placeholder="Descrição complementar do insumo" />
              )}
            </FormField>
          </div>
        </FormCard>

        {/* ── Section 2: Estoque ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <BarChart3 className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">
                Controle de estoque
              </h2>
              <p className="text-xs text-muted-foreground">
                Unidade, quantidades atual e mínima
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField control={control} name="unit" label="Unidade de medida" required>
              {(field) => (
                <Select {...field}>
                  <option value="un">Unidade (un)</option>
                  <option value="kg">Quilograma (kg)</option>
                  <option value="g">Grama (g)</option>
                  <option value="L">Litro (L)</option>
                  <option value="mL">Mililitro (mL)</option>
                  <option value="pct">Pacote (pct)</option>
                </Select>
              )}
            </FormField>

            <FormField control={control} name="currentStock" label="Estoque atual">
              {(field) => (
                <Input {...field} type="number" step="0.1" min="0" placeholder="0" />
              )}
            </FormField>

            <FormField control={control} name="minStock" label="Estoque mínimo">
              {(field) => (
                <Input {...field} type="number" step="0.1" min="0" placeholder="0" />
              )}
            </FormField>
          </div>

          <p className="text-xs text-muted-foreground -mt-1">
            Quando o estoque atual ficar abaixo do mínimo, o item aparecerá nos alertas.
          </p>
        </FormCard>

        {/* ── Section 3: Classificação ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Tag className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">
                Classificação & custo
              </h2>
              <p className="text-xs text-muted-foreground">
                Categoria, custo unitário e fornecedor
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField control={control} name="costPrice" label="Custo unitário (R$)">
              {(field) => (
                <Input {...field} type="number" step="0.01" min="0" placeholder="0,00" />
              )}
            </FormField>

            <FormField control={control} name="category" label="Categoria">
              {(field) => (
                <Input {...field} placeholder="Ex: Proteínas, Hortifruti..." />
              )}
            </FormField>

            <FormField control={control} name="supplier" label="Fornecedor">
              {(field) => (
                <Input {...field} placeholder="Nome do fornecedor" />
              )}
            </FormField>
          </div>
        </FormCard>

        {/* ── Footer ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/inventory')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEditing ? 'Salvar alterações' : 'Criar insumo'}
          </Button>
        </div>
      </form>
    </div>
  );
}
