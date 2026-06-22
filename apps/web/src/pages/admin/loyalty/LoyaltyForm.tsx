import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Heart, Settings } from 'lucide-react';
import {
  useCreateLoyaltyRewardMutation,
  useUpdateLoyaltyRewardMutation,
  useGetLoyaltyRewardsQuery,
} from '@/api/adminApi';
import { loyaltySchema, type LoyaltyFormData } from '@/schemas/admin/loyaltySchema';
import { useNotify } from '@/hooks/useNotify';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PriceInput } from '@/components/ui/PriceInput';
import { Toggle } from '@/components/ui/Toggle';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';

export default function LoyaltyForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: rewards = [], isLoading: loadingRewards } = useGetLoyaltyRewardsQuery();
  const existingReward = isEditing ? rewards.find((r: any) => r.id === id) : null;

  const [createLoyaltyReward, { isLoading: isCreating, error: createError }] = useCreateLoyaltyRewardMutation();
  const [updateLoyaltyReward, { isLoading: isUpdating, error: updateError }] = useUpdateLoyaltyRewardMutation();

  const error = createError || updateError;
  const isSaving = isCreating || isUpdating;

  const { control, handleSubmit, watch, setValue } = useForm<LoyaltyFormData>({
    resolver: zodResolver(loyaltySchema),
    defaultValues: {
      name: existingReward?.name ?? '',
      description: existingReward?.description ?? '',
      pointsRequired: existingReward?.pointsRequired ?? 100,
      rewardType: existingReward?.rewardType ?? 'discountPercent',
      rewardValue: existingReward?.rewardValue ?? 10,
      isActive: existingReward?.isActive ?? true,
      maxRedemptionsPerCustomer: existingReward?.maxRedemptionsPerCustomer ?? 0,
      cooldownHours: existingReward?.cooldownHours ?? 24,
      expirationHours: existingReward?.expirationHours ?? 72,
    },
  });

  const isActive = watch('isActive');
  const rewardType = watch('rewardType');

  const onSubmit = async (data: LoyaltyFormData) => {
    try {
      if (isEditing) {
        await updateLoyaltyReward({ id, data }).unwrap();
      } else {
        await createLoyaltyReward(data).unwrap();
      }
      notify.success(isEditing ? 'Recompensa atualizada com sucesso!' : 'Recompensa criada com sucesso!');
      navigate('/admin/loyalty');
    } catch {
      notify.error('Erro ao salvar a recompensa. Tente novamente.');
    }
  };

  if (isEditing && loadingRewards) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar Recompensa' : 'Nova Recompensa'}
        description={
          isEditing
            ? 'Atualize as informações desta recompensa.'
            : 'Preencha as informações para criar uma nova recompensa no programa de fidelidade.'
        }
        backTo="/admin/loyalty"
      />

      {!!error && (
        <ErrorAlert message="Ocorreu um erro ao salvar a recompensa. Tente novamente." />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Seção 1: Informações da Recompensa ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Heart className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Informações da Recompensa</h2>
              <p className="text-xs text-muted-foreground">Nome, tipo e valor da recompensa</p>
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-border/60">
            <div>
              <span className="text-sm font-medium text-foreground">Recompensa ativa</span>
              <p className="text-xs text-muted-foreground mt-0.5">Visível e disponível para os clientes</p>
            </div>
            <Toggle
              checked={isActive ?? true}
              onChange={(v) => setValue('isActive', v)}
            />
          </div>

          <FormField control={control} name="name" label="Nome" required>
            {(field) => (
              <Input {...field} placeholder="Ex: Desconto 10%, Pizza Grátis..." autoFocus={!isEditing} />
            )}
          </FormField>

          <FormField control={control} name="description" label="Descrição">
            {(field) => (
              <Input {...field} value={field.value ?? ''} placeholder="Descrição exibida para o cliente (opcional)" />
            )}
          </FormField>

          <FormField control={control} name="pointsRequired" label="Pontos necessários" required>
            {(field) => (
              <Input {...field} type="number" min={1} placeholder="100" />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField control={control} name="rewardType" label="Tipo de recompensa" required>
              {(field) => (
                <Select {...field}>
                  <option value="discountPercent">Desconto percentual (%)</option>
                  <option value="discountFixed">Desconto fixo (R$)</option>
                  <option value="freeProduct">Produto grátis</option>
                </Select>
              )}
            </FormField>

            <FormField
              control={control}
              name="rewardValue"
              label={rewardType === 'discountPercent' ? 'Valor (%)' : 'Valor (R$)'}
              required
            >
              {(field) => (
                rewardType === 'discountPercent' ? (
                  <Input {...field} type="number" min={1} max={100} placeholder="10" />
                ) : (
                  <PriceInput {...field} placeholder="0.00" />
                )
              )}
            </FormField>
          </div>
        </FormCard>

        {/* ── Seção 2: Regras de Resgate ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Settings className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Regras de Resgate</h2>
              <p className="text-xs text-muted-foreground">Controle de frequência e validade</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField
              control={control}
              name="cooldownHours"
              label="Intervalo entre resgates (h)"
            >
              {(field) => (
                <div>
                  <Input {...field} type="number" min={0} placeholder="24" />
                  <p className="text-xs text-muted-foreground mt-1">0 = sem intervalo</p>
                </div>
              )}
            </FormField>

            <FormField
              control={control}
              name="maxRedemptionsPerCustomer"
              label="Limite por cliente"
            >
              {(field) => (
                <div>
                  <Input {...field} type="number" min={0} placeholder="0" />
                  <p className="text-xs text-muted-foreground mt-1">0 = ilimitado</p>
                </div>
              )}
            </FormField>

            <FormField
              control={control}
              name="expirationHours"
              label="Validade do cupom (h)"
            >
              {(field) => (
                <div>
                  <Input {...field} type="number" min={1} placeholder="72" />
                  <p className="text-xs text-muted-foreground mt-1">Após resgatar</p>
                </div>
              )}
            </FormField>
          </div>
        </FormCard>

        {/* ── Footer ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/loyalty')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving}>
            {isEditing ? 'Salvar alterações' : 'Criar recompensa'}
          </Button>
        </div>
      </form>
    </div>
  );
}
