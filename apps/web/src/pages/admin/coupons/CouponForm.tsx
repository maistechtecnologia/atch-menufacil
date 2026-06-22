import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useGetCouponQuery, useCreateCouponMutation, useUpdateCouponMutation } from '@/api/adminApi';
import { couponSchema, type CouponFormData } from '@/schemas/admin/couponSchema';
import { useNotify } from '@/hooks/useNotify';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PriceInput } from '@/components/ui/PriceInput';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';

export default function CouponForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: coupon, isLoading: isLoadingCoupon } = useGetCouponQuery(id!, { skip: !isEditing });
  const [createCoupon, { isLoading: isCreating, error: createError }] = useCreateCouponMutation();
  const [updateCoupon, { isLoading: isUpdating, error: updateError }] = useUpdateCouponMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const { control, handleSubmit, reset } = useForm<CouponFormData>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: '',
      discountType: 'percent',
      discountValue: 0,
      minOrder: null,
      maxUses: null,
      validFrom: '',
      validUntil: '',
    },
  });

  useEffect(() => {
    if (coupon) {
      reset({
        code: coupon.code ?? '',
        discountType: coupon.discountType ?? 'percent',
        discountValue: coupon.discountValue ?? 0,
        minOrder: coupon.minOrder ?? null,
        maxUses: coupon.maxUses ?? null,
        validFrom: coupon.validFrom ? coupon.validFrom.slice(0, 10) : '',
        validUntil: coupon.validUntil ? coupon.validUntil.slice(0, 10) : '',
      });
    }
  }, [coupon, reset]);

  const onSubmit = async (data: CouponFormData) => {
    try {
      if (isEditing) {
        await updateCoupon({ id: id!, data }).unwrap();
      } else {
        await createCoupon(data).unwrap();
      }
      notify.success(isEditing ? 'Cupom atualizado com sucesso!' : 'Cupom criado com sucesso!');
      navigate('/admin/coupons');
    } catch {
      notify.error('Erro ao salvar o cupom. Tente novamente.');
    }
  };

  if (isEditing && isLoadingCoupon) return <FormPageSkeleton />;

  return (
    <div>
      <PageHeader
        title={isEditing ? 'Editar Cupom' : 'Novo Cupom'}
        backTo="/admin/coupons"
      />

      {!!error && (
        <ErrorAlert
          message="Ocorreu um erro ao salvar o cupom. Tente novamente."
          className="mb-6"
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <FormCard
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/admin/coupons')}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={isSaving}>
                {isEditing ? 'Salvar Alteracoes' : 'Criar Cupom'}
              </Button>
            </>
          }
        >
          <FormField control={control} name="code" label="Código" required>
            {(field) => (
              <Input
                {...field}
                placeholder="Ex: DESCONTO10, FRETEGRATIS..."
              />
            )}
          </FormField>

          <FormField control={control} name="discountType" label="Tipo de desconto" required>
            {(field) => (
              <Select {...field}>
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
              </Select>
            )}
          </FormField>

          <FormField control={control} name="discountValue" label="Valor do desconto" required>
            {(field) => (
              <PriceInput
                {...field}
                placeholder="0.00"
              />
            )}
          </FormField>

          <FormField control={control} name="minOrder" label="Pedido mínimo (opcional)">
            {(field) => (
              <PriceInput
                {...field}
                value={field.value ?? ''}
                placeholder="0.00"
              />
            )}
          </FormField>

          <FormField control={control} name="maxUses" label="Máximo de usos (opcional)">
            {(field) => (
              <Input
                {...field}
                value={field.value ?? ''}
                type="number"
                min={1}
                placeholder="Ilimitado"
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField control={control} name="validFrom" label="Valido a partir de" required>
              {(field) => (
                <Input
                  {...field}
                  type="date"
                />
              )}
            </FormField>

            <FormField control={control} name="validUntil" label="Valido ate" required>
              {(field) => (
                <Input
                  {...field}
                  type="date"
                />
              )}
            </FormField>
          </div>
        </FormCard>
      </form>
    </div>
  );
}
