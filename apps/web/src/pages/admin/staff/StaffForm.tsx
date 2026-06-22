import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Check, AlertCircle, Building2, User, Lock } from 'lucide-react';
import {
  useGetStaffMemberQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useGetRolesQuery,
  useGetUnitsQuery,
} from '@/api/adminApi';
import { usePermission } from '@/hooks/usePermission';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { useNotify } from '@/hooks/useNotify';
import { cn } from '@/utils/cn';

const staffSchema = z.object({
  name: z.string().min(2, 'Nome obrigatório'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres').optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

type StaffFormData = z.infer<typeof staffSchema>;

export default function StaffForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: member, isLoading: isLoadingMember } = useGetStaffMemberQuery(id!, { skip: !isEditing });
  const { data: customRoles = [] } = useGetRolesQuery();
  const { hasModule } = usePermission();
  const { data: units = [] } = useGetUnitsQuery(undefined, { skip: !hasModule('multiUnit') });
  const [createStaff, { isLoading: isCreating, error: createError }] = useCreateStaffMutation();
  const [updateStaff, { isLoading: isUpdating, error: updateError }] = useUpdateStaffMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const { control, handleSubmit, reset } = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      isActive: true,
    },
  });

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      reset({
        name: member.name ?? '',
        email: member.email ?? '',
        password: '',
        isActive: member.isActive ?? true,
      });
      setSelectedRoleId(member.roleId || null);
      setSelectedUnitId(member.unitId || null);
    }
  }, [member, reset]);

  const onSubmit = async (data: StaffFormData) => {
    if (!selectedRoleId) return;

    try {
      if (isEditing) {
        const updateData: any = {
          name: data.name,
          isActive: data.isActive,
          roleId: selectedRoleId,
          unitId: selectedUnitId,
        };
        if (data.password) {
          updateData.password = data.password;
        }
        await updateStaff({ id: id!, data: updateData }).unwrap();
        notify.success('Membro atualizado com sucesso');
      } else {
        await createStaff({
          name: data.name,
          email: data.email,
          password: data.password!,
          roleId: selectedRoleId,
          unitId: selectedUnitId || undefined,
        }).unwrap();
        notify.success('Membro criado com sucesso');
      }
      navigate('/admin/staff');
    } catch {
      notify.error('Erro ao salvar o membro');
    }
  };

  if (isEditing && isLoadingMember) return <FormPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar membro' : 'Novo membro'}
        description={
          isEditing
            ? 'Atualize as informações do membro da equipe.'
            : 'Preencha os dados para adicionar um novo membro à equipe.'
        }
        backTo="/admin/staff"
      />

      {!!error && (
        <ErrorAlert message="Erro ao salvar. Verifique os dados e tente novamente." />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Section 1: Informações ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Informações</h2>
              <p className="text-xs text-muted-foreground">Dados de identificação e acesso</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <FormField control={control} name="name" label="Nome completo" required>
                {(field) => (
                  <Input {...field} placeholder="Nome completo" autoFocus={!isEditing} />
                )}
              </FormField>
            </div>

            <FormField control={control} name="email" label="Email" required>
              {(field) => (
                <Input
                  {...field}
                  type="email"
                  placeholder="email@exemplo.com"
                  disabled={isEditing}
                />
              )}
            </FormField>

            <FormField
              control={control}
              name="password"
              label={isEditing ? 'Nova senha (deixe vazio para manter)' : 'Senha'}
              required={!isEditing}
            >
              {(field) => (
                <Input
                  {...field}
                  type="password"
                  placeholder={isEditing ? 'Deixe vazio para manter' : 'Mínimo 6 caracteres'}
                />
              )}
            </FormField>
          </div>

          {isEditing && (
            <div className="flex items-center justify-between pt-1 border-t border-border/60">
              <div>
                <p className="text-sm font-medium text-foreground">Membro ativo</p>
                <p className="text-xs text-muted-foreground mt-0.5">Controla o acesso ao sistema</p>
              </div>
              <FormField control={control} name="isActive" label="">
                {(field) => (
                  <Toggle checked={field.value} onChange={field.onChange} />
                )}
              </FormField>
            </div>
          )}
        </FormCard>

        {/* ── Section 2: Perfil de Acesso ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Shield className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">
                Perfil de acesso <span className="text-destructive">*</span>
              </h2>
              <p className="text-xs text-muted-foreground">Define as permissões deste membro</p>
            </div>
          </div>

          {customRoles.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800">Nenhum perfil cadastrado</p>
                <p className="text-xs text-amber-600 mt-0.5">
                  Crie ao menos um perfil de acesso antes de adicionar membros.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/admin/staff/roles/new')}
                  className="mt-2 text-xs font-bold text-primary hover:underline"
                >
                  Criar perfil agora
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {customRoles.map((cr: any) => {
                const isSelected = selectedRoleId === cr.id;
                return (
                  <button
                    key={cr.id}
                    type="button"
                    onClick={() => setSelectedRoleId(cr.id)}
                    className={cn(
                      'w-full flex items-center gap-3.5 p-4 rounded-xl border-2 text-left transition-all duration-150',
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                        : 'border-border hover:border-ring/50 hover:bg-muted/30',
                    )}
                  >
                    <div
                      className={cn(
                        'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                        isSelected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Shield className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground leading-snug">{cr.name}</p>
                      {cr.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{cr.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {cr.permissions?.length || 0} permissão(ões)
                      </p>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {!selectedRoleId && customRoles.length > 0 && (
            <p className="text-xs text-destructive mt-1">Selecione um perfil de acesso</p>
          )}
        </FormCard>

        {/* ── Section 3: Unidade (condicional) ── */}
        {units.length > 0 && (
          <FormCard>
            <div className="flex items-center gap-2.5 pb-1">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Unidade</h2>
                <p className="text-xs text-muted-foreground">
                  Deixe em "Todas" para acesso global
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {/* Todas as unidades */}
              <button
                type="button"
                onClick={() => setSelectedUnitId(null)}
                className={cn(
                  'w-full flex items-center gap-3.5 p-4 rounded-xl border-2 text-left transition-all duration-150',
                  !selectedUnitId
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                    : 'border-border hover:border-ring/50 hover:bg-muted/30',
                )}
              >
                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                    !selectedUnitId ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm text-foreground">Todas as unidades</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Acesso a dados de todas as unidades</p>
                </div>
                {!selectedUnitId && <Check className="w-4 h-4 text-primary shrink-0" />}
              </button>

              {units.map((unit: any) => {
                const isSelected = selectedUnitId === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => setSelectedUnitId(unit.id)}
                    className={cn(
                      'w-full flex items-center gap-3.5 p-4 rounded-xl border-2 text-left transition-all duration-150',
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                        : 'border-border hover:border-ring/50 hover:bg-muted/30',
                    )}
                  >
                    <div
                      className={cn(
                        'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                        isSelected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground leading-snug">
                        {unit.name}
                        {unit.isHeadquarters && (
                          <span className="ml-1.5 text-xs text-muted-foreground font-normal">(Matriz)</span>
                        )}
                      </p>
                      {unit.address && (
                        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{unit.address}</p>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          </FormCard>
        )}

        {/* ── Footer actions ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/staff')}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            loading={isSaving}
            disabled={!selectedRoleId || customRoles.length === 0}
          >
            <Lock className="w-4 h-4" />
            {isEditing ? 'Salvar alterações' : 'Criar membro'}
          </Button>
        </div>
      </form>
    </div>
  );
}
