import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FolderTree, ImageIcon } from 'lucide-react';
import { useGetCategoryQuery, useCreateCategoryMutation, useUpdateCategoryMutation } from '@/api/adminApi';
import { categorySchema, type CategoryFormData } from '@/schemas/admin/categorySchema';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Toggle } from '@/components/ui/Toggle';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { useNotify } from '@/hooks/useNotify';

export default function CategoryForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: category, isLoading: isLoadingCategory } = useGetCategoryQuery(id!, { skip: !isEditing });
  const [createCategory, { isLoading: isCreating, error: createError }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating, error: updateError }] = useUpdateCategoryMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const { control, handleSubmit, reset } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
      imageUrl: null,
      sortOrder: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    if (category) {
      reset({
        name: category.name ?? '',
        description: category.description ?? '',
        imageUrl: category.imageUrl ?? null,
        sortOrder: category.sortOrder ?? 0,
        isActive: category.isActive ?? true,
      });
    }
  }, [category, reset]);

  const onSubmit = async (data: CategoryFormData) => {
    try {
      if (isEditing) {
        await updateCategory({ id: id!, data }).unwrap();
        notify.success('Categoria atualizada com sucesso');
      } else {
        await createCategory(data).unwrap();
        notify.success('Categoria criada com sucesso');
      }
      navigate('/admin/categories');
    } catch {
      notify.error('Erro ao salvar a categoria');
    }
  };

  if (isEditing && isLoadingCategory) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar categoria' : 'Nova categoria'}
        description={
          isEditing
            ? 'Atualize as informações da categoria.'
            : 'Preencha as informações para criar uma nova categoria no cardápio.'
        }
        backTo="/admin/categories"
      />

      {!!error && (
        <ErrorAlert
          message="Ocorreu um erro ao salvar a categoria. Tente novamente."
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Section 1: Informações Básicas ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <FolderTree className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Informações básicas</h2>
              <p className="text-xs text-muted-foreground">Nome, descrição e visibilidade</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5">
            <FormField control={control} name="name" label="Nome da categoria" required>
              {(field) => (
                <Input
                  {...field}
                  placeholder="Ex: Pizzas, Bebidas, Sobremesas..."
                  autoFocus={!isEditing}
                />
              )}
            </FormField>

            <FormField control={control} name="description" label="Descrição">
              {(field) => (
                <Textarea
                  {...field}
                  value={field.value ?? ''}
                  placeholder="Descreva brevemente esta categoria... (opcional)"
                  rows={3}
                />
              )}
            </FormField>
          </div>

          {/* Status + Sort order inline */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-5 pt-1 border-t border-border/60">
            <div className="flex items-center justify-between sm:flex-col sm:items-start sm:justify-start gap-1.5">
              <label className="text-sm font-medium text-foreground">Categoria ativa</label>
              <p className="text-xs text-muted-foreground hidden sm:block">Visível no cardápio</p>
              <FormField control={control} name="isActive" label="">
                {(field) => (
                  <Toggle checked={field.value} onChange={field.onChange} />
                )}
              </FormField>
            </div>
            <div className="flex-1 max-w-[180px]">
              <FormField control={control} name="sortOrder" label="Ordem de exibição">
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
              <ImageIcon className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Imagem</h2>
              <p className="text-xs text-muted-foreground">Foto da categoria exibida no cardápio</p>
            </div>
          </div>

          <FormField control={control} name="imageUrl" label="">
            {(field) => (
              <ImageUpload value={field.value} onChange={field.onChange} />
            )}
          </FormField>
        </FormCard>

        {/* ── Footer actions ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/categories')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEditing ? 'Salvar alterações' : 'Criar categoria'}
          </Button>
        </div>
      </form>
    </div>
  );
}
