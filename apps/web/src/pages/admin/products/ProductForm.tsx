import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, GripVertical, Package, Tag, Layers, Puzzle } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  useGetProductQuery,
  useGetCategoriesQuery,
  useGetExtraGroupsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
} from '@/api/adminApi';
import { productSchema, type ProductFormData } from '@/schemas/admin/productSchema';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { PriceInput } from '@/components/ui/PriceInput';
import { Toggle } from '@/components/ui/Toggle';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';

const DIETARY_TAG_OPTIONS = [
  { key: 'vegetariano', label: 'Vegetariano' },
  { key: 'vegano', label: 'Vegano' },
  { key: 'sem_gluten', label: 'Sem Glúten' },
  { key: 'sem_lactose', label: 'Sem Lactose' },
];

export default function ProductForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: product, isLoading: isLoadingProduct } = useGetProductQuery(id!, { skip: !isEditing });
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: extraGroups = [] } = useGetExtraGroupsQuery();
  const [createProduct, { isLoading: isCreating, error: createError }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating, error: updateError }] = useUpdateProductMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const { control, handleSubmit, reset, register, watch, setValue } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      description: '',
      base_price: 0,
      category_id: '',
      image_url: null,
      is_active: true,
      sort_order: 0,
      min_variations: 0,
      max_variations: 0,
      dietary_tags: [],
      variations: [],
      extra_group_ids: [],
    },
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'variations',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleVariationDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fields.findIndex((f) => f.id === active.id);
      const newIndex = fields.findIndex((f) => f.id === over.id);
      move(oldIndex, newIndex);
    }
  };

  const watchedExtraGroupIds = watch('extra_group_ids');
  const watchedDietaryTags = watch('dietary_tags');

  const handleToggleDietaryTag = (tag: string) => {
    const current = watchedDietaryTags ?? [];
    if (current.includes(tag)) {
      setValue('dietary_tags', current.filter((t: string) => t !== tag));
    } else {
      setValue('dietary_tags', [...current, tag]);
    }
  };

  useEffect(() => {
    if (product) {
      reset({
        name: product.name ?? '',
        description: product.description ?? '',
        base_price: product.base_price ?? 0,
        category_id: product.category_id ?? '',
        image_url: product.image_url ?? null,
        is_active: product.is_active ?? true,
        sort_order: product.sort_order ?? 0,
        min_variations: product.min_variations ?? 0,
        max_variations: product.max_variations ?? 0,
        dietary_tags: product.dietary_tags ?? [],
        variations: product.variations?.map((v: any) => ({
          name: v.name,
          description: v.description ?? '',
          price: Number(v.price),
        })) ?? [],
        extra_group_ids: product.extra_groups?.map((g: any) => g.id) ?? [],
      });
    }
  }, [product, reset]);

  const onSubmit = async (data: ProductFormData) => {
    try {
      if (isEditing) {
        await updateProduct({ id: id!, data }).unwrap();
        notify.success('Produto atualizado com sucesso');
      } else {
        await createProduct(data).unwrap();
        notify.success('Produto criado com sucesso');
      }
      navigate('/admin/products');
    } catch {
      notify.error('Erro ao salvar o produto');
    }
  };

  const handleToggleExtraGroup = (groupId: string) => {
    const current = watchedExtraGroupIds ?? [];
    if (current.includes(groupId)) {
      setValue(
        'extra_group_ids',
        current.filter((id: string) => id !== groupId),
      );
    } else {
      setValue('extra_group_ids', [...current, groupId]);
    }
  };

  if (isEditing && isLoadingProduct) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar produto' : 'Novo produto'}
        description={isEditing ? 'Atualize as informações do produto.' : 'Preencha as informações para cadastrar um novo produto no cardápio.'}
        backTo="/admin/products"
      />

      {!!error && (
        <ErrorAlert
          message="Ocorreu um erro ao salvar o produto. Tente novamente."
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Section 1: Informações Básicas ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Package className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Informações básicas</h2>
              <p className="text-xs text-muted-foreground">Nome, categoria, preço e visibilidade</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <FormField control={control} name="name" label="Nome do produto" required>
                {(field) => (
                  <Input
                    {...field}
                    placeholder="Ex: Pizza Margherita, Coca-Cola 350ml..."
                    autoFocus={!isEditing}
                  />
                )}
              </FormField>
            </div>

            <FormField control={control} name="category_id" label="Categoria" required>
              {(field) => (
                <Select {...field}>
                  <option value="">Selecione uma categoria</option>
                  {categories.map((cat: any) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>

            <FormField control={control} name="base_price" label="Preço base" required>
              {(field) => (
                <PriceInput {...field} placeholder="0,00" />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField control={control} name="description" label="Descrição">
                {(field) => (
                  <Textarea
                    {...field}
                    value={field.value ?? ''}
                    placeholder="Descreva os ingredientes, porção, diferenciais... (opcional)"
                    rows={3}
                  />
                )}
              </FormField>
            </div>
          </div>

          {/* Status + Sort order inline */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-5 pt-1 border-t border-border/60">
            <div className="flex items-center justify-between sm:flex-col sm:items-start sm:justify-start gap-1.5">
              <label className="text-sm font-medium text-foreground">Produto ativo</label>
              <p className="text-xs text-muted-foreground hidden sm:block">Visível no cardápio</p>
              <FormField control={control} name="is_active" label="">
                {(field) => (
                  <Toggle checked={field.value} onChange={field.onChange} />
                )}
              </FormField>
            </div>
            <div className="flex-1 max-w-[180px]">
              <FormField control={control} name="sort_order" label="Ordem de exibição">
                {(field) => (
                  <Input
                    {...field}
                    type="number"
                    min={0}
                    placeholder="0"
                  />
                )}
              </FormField>
              <p className="text-xs text-muted-foreground mt-1">Menor número = aparece primeiro</p>
            </div>
          </div>
        </FormCard>

        {/* ── Section 2: Imagem ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <svg className="w-3.5 h-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Imagem</h2>
              <p className="text-xs text-muted-foreground">Foto do produto exibida no cardápio</p>
            </div>
          </div>

          <FormField control={control} name="image_url" label="">
            {(field) => (
              <ImageUpload value={field.value} onChange={field.onChange} />
            )}
          </FormField>
        </FormCard>

        {/* ── Section 3: Tags alimentares ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Tag className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Tags alimentares</h2>
              <p className="text-xs text-muted-foreground">Restrições e preferências exibidas no cardápio</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {DIETARY_TAG_OPTIONS.map((tag) => {
              const isSelected = watchedDietaryTags?.includes(tag.key) ?? false;
              return (
                <label
                  key={tag.key}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-all duration-150 select-none',
                    isSelected
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-border hover:border-ring/50 hover:bg-muted/50 text-foreground',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleDietaryTag(tag.key)}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      'w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 transition-colors',
                      isSelected ? 'bg-primary border-primary' : 'border-border',
                    )}
                  >
                    {isSelected && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <span className="text-sm font-medium">{tag.label}</span>
                </label>
              );
            })}
          </div>
        </FormCard>

        {/* ── Section 4: Variações ── */}
        <FormCard>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Layers className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Variações</h2>
                <p className="text-xs text-muted-foreground">Tamanhos, sabores ou outras opções</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ name: '', description: '', price: 0 })}
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar
            </Button>
          </div>

          {fields.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 px-4 rounded-xl border border-dashed border-border text-center">
              <Layers className="w-6 h-6 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">
                Nenhuma variação cadastrada.
              </p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">
                Adicione variações como tamanhos ou sabores.
              </p>
            </div>
          ) : (
            <>
              {/* Min/max controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={control} name="min_variations" label="Seleções mínimas">
                  {(field) => (
                    <Input {...field} type="number" min={0} placeholder="0 = opcional" />
                  )}
                </FormField>
                <FormField control={control} name="max_variations" label="Seleções máximas">
                  {(field) => (
                    <Input {...field} type="number" min={0} placeholder="0 = sem limite" />
                  )}
                </FormField>
              </div>
              <p className="text-xs text-muted-foreground -mt-1">
                Min=0 Max=0: opcional · Min=1 Max=1: obrigatório (escolha única) · Min=1 Max=N: escolher entre 1 e N.
              </p>

              {/* Variation rows with drag-and-drop */}
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleVariationDragEnd}
              >
                <SortableContext
                  items={fields.map((f) => f.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {fields.map((field, index) => (
                      <SortableVariation
                        key={field.id}
                        id={field.id}
                        index={index}
                        register={register}
                        onRemove={() => remove(index)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </>
          )}
        </FormCard>

        {/* ── Section 5: Grupos de extras ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Puzzle className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Grupos de extras</h2>
              <p className="text-xs text-muted-foreground">Adicionais vinculados a este produto</p>
            </div>
          </div>

          {extraGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 px-4 rounded-xl border border-dashed border-border text-center">
              <Puzzle className="w-6 h-6 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">Nenhum grupo de extras disponível.</p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">
                Crie grupos de extras para habilitar adicionais.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {extraGroups.map((group: any) => {
                const isSelected = watchedExtraGroupIds?.includes(group.id) ?? false;
                return (
                  <label
                    key={group.id}
                    className={cn(
                      'flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all duration-150',
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-ring/50 hover:bg-muted/30',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleExtraGroup(group.id)}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        'mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors',
                        isSelected ? 'bg-primary border-primary' : 'border-border bg-background',
                      )}
                    >
                      {isSelected && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}>
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm font-medium leading-snug', isSelected ? 'text-primary' : 'text-foreground')}>
                        {group.name}
                      </p>
                      {group.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                          {group.description}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </FormCard>

        {/* ── Footer actions ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/products')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEditing ? 'Salvar alterações' : 'Criar produto'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function SortableVariation({
  id,
  index,
  register,
  onRemove,
}: {
  id: string;
  index: number;
  register: any;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'p-4 bg-muted/40 rounded-xl border border-border/60 space-y-3 transition-shadow',
        isDragging && 'shadow-lg',
      )}
    >
      <div className="flex items-start gap-2">
        {/* Drag handle */}
        <button
          type="button"
          className="mt-7 cursor-grab active:cursor-grabbing p-1 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
          {...attributes}
          {...listeners}
          title="Reordenar"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        {/* Name + Price */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Nome <span className="text-destructive" aria-hidden="true">*</span>
            </label>
            <Input
              {...register(`variations.${index}.name`)}
              placeholder="Ex: Pequena, Média, Grande..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Preço</label>
            <PriceInput
              {...register(`variations.${index}.price`, { valueAsNumber: true })}
              placeholder="0,00"
            />
          </div>
        </div>

        {/* Remove */}
        <button
          type="button"
          onClick={onRemove}
          className="mt-7 p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          title="Remover variação"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Description */}
      <div className="pl-8">
        <label className="block text-sm font-medium text-foreground mb-1.5">
          Descrição{' '}
          <span className="text-muted-foreground font-normal">(opcional)</span>
        </label>
        <Input
          {...register(`variations.${index}.description`)}
          placeholder="Ex: 500ml, serve 2 pessoas..."
        />
      </div>
    </div>
  );
}
