import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Mail, Shield, Lock, Save, Check, KeyRound } from 'lucide-react';
import { useGetProfileQuery, useUpdateProfileMutation, useChangePasswordMutation } from '@/api/adminApi';
import { useNotify } from '@/hooks/useNotify';
import { profileSchema, type ProfileFormData, passwordChangeSchema, type PasswordChangeFormData } from '@/schemas/admin/profileSchema';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { SettingsPageSkeleton } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/ui/PageHeader';

const SYSTEM_ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Administrador',
  admin: 'Administrador',
  manager: 'Gerente',
  cashier: 'Caixa',
  kitchen: 'Cozinha',
};

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  products: 'Produtos',
  categories: 'Categorias',
  orders: 'Pedidos',
  customers: 'Clientes',
  delivery: 'Entregas',
  coupons: 'Cupons',
  loyalty: 'Fidelidade',
  kds: 'KDS',
  reports: 'Relatórios',
  deliveryDriver: 'Painel Entregador',
};

const ACTION_LABELS: Record<string, string> = {
  create: 'Criar',
  read: 'Visualizar',
  update: 'Editar',
  delete: 'Remover',
  cancel: 'Cancelar',
};

const getRoleLabel = (role: string) => SYSTEM_ROLE_LABELS[role] || role;

export default function Profile() {
  const notify = useNotify();
  const { data: profile, isLoading } = useGetProfileQuery();
  const [updateProfile, { isLoading: isSavingName, error: nameError }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: isSavingPassword, error: passwordError }] = useChangePasswordMutation();

  const isAdmin = ['admin', 'super_admin'].includes(profile?.systemRole || profile?.role || '');

  // Group permissions by module
  const permissionsByModule = useMemo(() => {
    const permissions = profile?.role?.permissions || [];
    if (permissions.length === 0) return {};
    const grouped: Record<string, string[]> = {};
    for (const perm of permissions) {
      const key = perm.key || '';
      const [mod, action] = key.split(':');
      if (!mod) continue;
      if (!grouped[mod]) grouped[mod] = [];
      if (action) grouped[mod].push(action);
    }
    return grouped;
  }, [profile?.role?.permissions]);

  const [nameSuccess, setNameSuccess] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const {
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '' },
  });

  const {
    control: passwordControl,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
  } = useForm<PasswordChangeFormData>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (profile) {
      resetProfile({ name: profile.name ?? '' });
    }
  }, [profile, resetProfile]);

  const onSubmitProfile = async (data: ProfileFormData) => {
    if (!profile) return;
    try {
      await updateProfile({ id: profile.id, name: data.name }).unwrap();
      setNameSuccess('Nome atualizado com sucesso!');
      notify.success('Nome atualizado com sucesso!');
      setTimeout(() => setNameSuccess(''), 3000);
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao atualizar nome.');
    }
  };

  const onSubmitPassword = async (data: PasswordChangeFormData) => {
    try {
      await changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      }).unwrap();
      setPasswordSuccess('Senha alterada com sucesso!');
      notify.success('Senha alterada com sucesso!');
      resetPassword();
      setTimeout(() => setPasswordSuccess(''), 3000);
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao alterar senha. Verifique sua senha atual.');
    }
  };

  if (isLoading) return <SettingsPageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meu Perfil"
        description="Gerencie suas informações pessoais e senha"
      />

      {/* Profile Info Card */}
      <div className="bg-card rounded-2xl border border-border p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-2xl">
            {profile?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">{profile?.name}</h2>
            <div className="flex items-center gap-4 mt-1">
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="w-4 h-4" />
                {profile?.email}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Shield className="w-4 h-4" />
                {getRoleLabel(profile?.systemRole || '')}
                {profile?.role?.name && ` - ${profile.role.name}`}
              </span>
            </div>
            {profile?.createdAt && (
              <p className="text-xs text-muted-foreground mt-1">
                Membro desde {new Date(profile.createdAt).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Edit Name Section */}
      <form onSubmit={handleProfileSubmit(onSubmitProfile)}>
        <FormCard
          footer={
            <Button type="submit" loading={isSavingName}>
              <Save className="w-4 h-4" />
              Salvar Nome
            </Button>
          }
        >
          <div className="flex items-center gap-2 mb-2">
            <User className="w-5 h-5 text-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Informacoes Pessoais</h3>
          </div>

          {nameSuccess && (
            <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl text-primary-700 text-sm">
              {nameSuccess}
            </div>
          )}

          {!!nameError && (
            <ErrorAlert message="Erro ao atualizar nome. Tente novamente." />
          )}

          <div className="max-w-lg space-y-4">
            <FormField control={profileControl} name="name" label="Nome" required>
              {(field) => (
                <Input {...field} placeholder="Seu nome" />
              )}
            </FormField>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
              <Input
                value={profile?.email || ''}
                disabled
                className="bg-muted text-muted-foreground cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-muted-foreground">O email nao pode ser alterado.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Funcao</label>
              <Input
                value={getRoleLabel(profile?.systemRole || '')}
                disabled
                className="bg-muted text-muted-foreground cursor-not-allowed"
              />
            </div>
          </div>
        </FormCard>
      </form>

      {/* Change Password Section */}
      <form onSubmit={handlePasswordSubmit(onSubmitPassword)}>
        <FormCard
          footer={
            <Button type="submit" loading={isSavingPassword}>
              <Lock className="w-4 h-4" />
              Alterar Senha
            </Button>
          }
        >
          <div className="flex items-center gap-2 mb-2">
            <KeyRound className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Alterar Senha</h3>
          </div>

          {passwordSuccess && (
            <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl text-primary-700 text-sm">
              {passwordSuccess}
            </div>
          )}

          {!!passwordError && (
            <ErrorAlert message="Erro ao alterar senha. Verifique sua senha atual." />
          )}

          <div className="max-w-lg space-y-4">
            <FormField control={passwordControl} name="currentPassword" label="Senha atual" required>
              {(field) => (
                <PasswordInput
                  {...field}
                  placeholder="Digite sua senha atual"
                />
              )}
            </FormField>

            <FormField control={passwordControl} name="newPassword" label="Nova senha" required>
              {(field) => (
                <PasswordInput
                  {...field}
                  placeholder="Digite a nova senha (min. 6 caracteres)"
                />
              )}
            </FormField>

            <FormField control={passwordControl} name="confirmPassword" label="Confirmar nova senha" required>
              {(field) => (
                <PasswordInput
                  {...field}
                  placeholder="Confirme a nova senha"
                />
              )}
            </FormField>
          </div>
        </FormCard>
      </form>

      {/* Access Profile & Permissions */}
      <FormCard>
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="w-5 h-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Perfil de Acesso</h3>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800">
            <Shield className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">
              {getRoleLabel(profile?.systemRole || profile?.role || '')}
            </span>
          </div>
          {profile?.role?.name && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
              <span className="text-sm font-semibold text-purple-700 dark:text-purple-400">
                {profile.role.name}
              </span>
            </div>
          )}
        </div>

        {isAdmin ? (
          <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-primary-700" />
              <p className="text-sm font-semibold text-primary-700">Acesso completo</p>
            </div>
            <p className="text-xs text-primary-700 mt-1 opacity-80">
              Administradores possuem acesso total a todas as funcionalidades do sistema.
            </p>
          </div>
        ) : Object.keys(permissionsByModule).length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Suas permissões no sistema:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(permissionsByModule).map(([mod, actions]) => (
                <div key={mod} className="bg-muted rounded-xl p-3 border border-border">
                  <p className="text-sm font-semibold text-foreground mb-1.5">
                    {MODULE_LABELS[mod] || mod}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {actions.map((action) => (
                      <span
                        key={action}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-card border border-border text-xs text-muted-foreground"
                      >
                        <Check className="w-3 h-3 text-primary" />
                        {ACTION_LABELS[action] || action}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhuma permissão personalizada configurada.</p>
        )}
      </FormCard>
    </div>
  );
}
