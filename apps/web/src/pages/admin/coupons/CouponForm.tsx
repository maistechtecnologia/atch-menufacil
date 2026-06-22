import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ticket, Percent, CalendarRange, ShieldCheck } from 'lucide-react';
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
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar cupom' : 'Novo cupom'}
        description={
          isEditing
            ? 'Atualize as informações do cupom de desconto.'
            : 'Preencha as informações para criar um novo cupom de desconto.'
        }
        backTo="/admin/coupons"
      />

      {!!error && (
        <ErrorAlert message="Ocorreu um erro ao salvar o cupom. Tente novamente." />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Section 1: Código ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Ticket className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Código do cupom</h2>
              <p className="text-xs text-muted-foreground">Identificador único usado pelo cliente no checkout</p>
            </div>
          </div>

          <FormField control={control} name="code" label="Código" required>
            {(field) => (
              <Input
                {...field}
                placeholder="Ex: DESCONTO10, FRETEGRATIS, BEMVINDO20..."
                autoFocus={!isEditing}
                className="uppercase"
              />
            )}
          </FormField>
        </FormCard>

        {/* ── Section 2: Desconto ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Percent className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Desconto</h2>
              <p className="text-xs text-muted-foreground">Tipo e valor do desconto aplicado</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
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
                <PriceInput {...field} placeholder="0,00" />
              )}
            </FormField>
          </div>
        </FormCard>

        {/* ── Section 3: Validade ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <CalendarRange className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Validade</h2>
              <p className="text-xs text-muted-foreground">Período em que o cupom poderá ser utilizado</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField control={control} name="validFrom" label="Válido a partir de" required>
              {(field) => (
                <Input {...field} type="date" />
              )}
            </FormField>

            <FormField control={control} name="validUntil" label="Válido até" required>
              {(field) => (
                <Input {...field} type="date" />
              )}
            </FormField>
          </div>
        </FormCard>

        {/* ── Section 4: Limites ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Limites de uso</h2>
              <p className="text-xs text-muted-foreground">Restrições opcionais de uso do cupom</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <FormField control={control} name="minOrder" label="Pedido mínimo (opcional)">
                {(field) => (
                  <PriceInput
                    {...field}
                    value={field.value ?? ''}
                    placeholder="0,00"
                  />
                )}
              </FormField>
              <p className="text-xs text-muted-foreground mt-1">
                Valor mínimo do pedido para aplicar o cupom.
              </p>
            </div>

            <div>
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
              <p className="text-xs text-muted-foreground mt-1">
                Deixe em branco para usos ilimitados.
              </p>
            </div>
          </div>
        </FormCard>

        {/* ── Footer actions ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/coupons')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEditing ? 'Salvar alterações' : 'Criar cupom'}
          </Button>
        </div>
      </form>
    </div>
  );
}
