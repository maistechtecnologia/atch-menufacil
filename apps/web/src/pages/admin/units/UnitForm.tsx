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
  slug: z
    .string()
    .min(1, 'Slug obrigatório')
    .regex(/^[a-z0-9-]+$/, 'Apenas letras minúsculas, números e hifens'),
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
        {/* Section 1: Dados da Unidade */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">
                Dados da unidade
              </h2>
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
              {(field) => <Input {...field} placeholder="Ex: centro" />}
            </FormField>

            <FormField control={control} name="phone" label="Telefone">
              {(field) => <Input {...field} placeholder="(11) 99999-0000" />}
            </FormField>

            <div className="sm:col-span-2">
              <FormField control={control} name="address" label="Endereço">
                {(field) => <Input {...field} placeholder="Rua, número — Cidade" />}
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

        {/* Section 2: Horário de Funcionamento */}
        <FormCard>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Clock className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">
                  Horário de funcionamento
                </h2>
                <p className="text-xs text-muted-foreground">
                  Defina horários específicos para esta unidade
                </p>
              </div>
            </div>
            <Toggle checked={useCustomHours} onChange={setUseCustomHours} />
          </div>

          {!useCustomHours && (
            <p className="text-xs text-muted-foreground">Usando horário do tenant principal.</p>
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
                  const h = businessHours[day.key] || {
                    open: false,
                    openTime: '08:00',
                    closeTime: '22:00',
                  };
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

        {/* Footer actions */}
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
