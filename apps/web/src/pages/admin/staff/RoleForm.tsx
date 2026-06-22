import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Shield, Check } from 'lucide-react';
import {
  useGetRoleQuery,
  useGetPermissionsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
} from '@/api/adminApi';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import { useNotify } from '@/hooks/useNotify';
import { cn } from '@/utils/cn';

const ACTION_LABELS: Record<string, string> = {
  create: 'Criar',
  read: 'Visualizar',
  update: 'Editar',
  delete: 'Remover',
  cancel: 'Cancelar',
};

export default function RoleForm() {
  const { roleId } = useParams<{ roleId: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!roleId;

  const { data: role, isLoading: isLoadingRole } = useGetRoleQuery(roleId!, { skip: !isEditing });
  const { data: permissions = [], isLoading: isLoadingPermissions } = useGetPermissionsQuery();
  const [createRole, { isLoading: isCreating, error: createError }] = useCreateRoleMutation();
  const [updateRole, { isLoading: isUpdating, error: updateError }] = useUpdateRoleMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());

  // Group permissions by module
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, { moduleKey: string; moduleName: string; permissions: any[] }> = {};
    for (const perm of permissions) {
      const moduleKey = perm.module?.key || 'other';
      if (!groups[moduleKey]) {
        groups[moduleKey] = {
          moduleKey,
          moduleName: perm.module?.name || moduleKey,
          permissions: [],
        };
      }
      groups[moduleKey].permissions.push(perm);
    }
    return Object.values(groups).sort((a, b) => a.moduleName.localeCompare(b.moduleName));
  }, [permissions]);

  useEffect(() => {
    if (role) {
      setName(role.name || '');
      setDescription(role.description || '');
      setSelectedPermissions(new Set(role.permissions?.map((p: any) => p.id) || []));
    }
  }, [role]);

  const togglePermission = (permId: string) => {
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) {
        next.delete(permId);
      } else {
        next.add(permId);
      }
      return next;
    });
  };

  const toggleModule = (modulePerms: any[]) => {
    const allSelected = modulePerms.every((p) => selectedPermissions.has(p.id));
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      for (const p of modulePerms) {
        if (allSelected) {
          next.delete(p.id);
        } else {
          next.add(p.id);
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        permissionIds: Array.from(selectedPermissions),
      };

      if (isEditing) {
        await updateRole({ id: roleId!, data: payload }).unwrap();
        notify.success('Perfil atualizado com sucesso');
      } else {
        await createRole(payload).unwrap();
        notify.success('Perfil criado com sucesso');
      }
      navigate('/admin/staff/roles');
    } catch {
      notify.error('Erro ao salvar o perfil');
    }
  };

  if ((isEditing && isLoadingRole) || isLoadingPermissions) return <FormPageSkeleton />;

  const allSelected = selectedPermissions.size === permissions.length;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar perfil' : 'Novo perfil'}
        description={
          isEditing
            ? 'Atualize as informações e permissões do perfil.'
            : 'Configure as permissões para este perfil de acesso.'
        }
        backTo="/admin/staff/roles"
      />

      {!!error && (
        <ErrorAlert message="Erro ao salvar o perfil. Tente novamente." />
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* ── Section 1: Informações do Perfil ── */}
        <FormCard>
          <div className="flex items-center gap-2.5 pb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Shield className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground leading-tight">Informações do perfil</h2>
              <p className="text-xs text-muted-foreground">Nome e descrição exibidos na seleção de membro</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Nome do perfil <span className="text-destructive" aria-hidden="true">*</span>
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Atendente, Supervisor, Cozinheiro..."
                autoFocus={!isEditing}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Descrição <span className="text-muted-foreground font-normal">(opcional)</span>
              </label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Breve descrição das responsabilidades"
              />
            </div>
          </div>
        </FormCard>

        {/* ── Section 2: Permissões ── */}
        <FormCard>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Check className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Permissões</h2>
                <p className="text-xs text-muted-foreground">
                  {selectedPermissions.size}/{permissions.length} selecionada(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (allSelected) {
                  setSelectedPermissions(new Set());
                } else {
                  setSelectedPermissions(new Set(permissions.map((p: any) => p.id)));
                }
              }}
              className="text-xs font-semibold text-primary hover:underline shrink-0"
            >
              {allSelected ? 'Desmarcar tudo' : 'Selecionar tudo'}
            </button>
          </div>

          <div className="space-y-3">
            {groupedPermissions.map((group) => {
              const moduleAllSelected = group.permissions.every((p) =>
                selectedPermissions.has(p.id),
              );
              const moduleSomeSelected = group.permissions.some((p) =>
                selectedPermissions.has(p.id),
              );

              return (
                <div
                  key={group.moduleKey}
                  className="rounded-xl border border-border overflow-hidden"
                >
                  {/* Module header — click to toggle entire module */}
                  <button
                    type="button"
                    onClick={() => toggleModule(group.permissions)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors duration-150',
                      moduleAllSelected ? 'bg-primary/5' : 'bg-muted/40 hover:bg-muted/60',
                    )}
                  >
                    {/* Module initial avatar */}
                    <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold">
                        {group.moduleName.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-sm text-foreground">
                        {group.moduleName}
                      </span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {group.permissions.filter((p) => selectedPermissions.has(p.id)).length}
                        /{group.permissions.length}
                      </span>
                    </div>

                    {/* Module checkbox indicator */}
                    <div
                      className={cn(
                        'w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors',
                        moduleAllSelected
                          ? 'bg-primary border-primary'
                          : moduleSomeSelected
                            ? 'border-primary bg-primary/20'
                            : 'border-border',
                      )}
                    >
                      {(moduleAllSelected || moduleSomeSelected) && (
                        <Check className="w-2.5 h-2.5 text-white" />
                      )}
                    </div>
                  </button>

                  {/* Permission checkboxes grid */}
                  <div className="px-4 py-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 border-t border-border/60 bg-card">
                    {group.permissions.map((perm: any) => {
                      const isSelected = selectedPermissions.has(perm.id);
                      const action = perm.key?.split(':')[1];
                      return (
                        <label
                          key={perm.id}
                          className={cn(
                            'flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors duration-150 select-none',
                            isSelected
                              ? 'bg-primary/5 text-primary font-medium'
                              : 'text-muted-foreground hover:bg-muted/50',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => togglePermission(perm.id)}
                            className="sr-only"
                          />
                          <div
                            className={cn(
                              'w-3.5 h-3.5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors',
                              isSelected ? 'bg-primary border-primary' : 'border-border',
                            )}
                          >
                            {isSelected && (
                              <Check className="w-2 h-2 text-white" />
                            )}
                          </div>
                          <span className="leading-none">
                            {ACTION_LABELS[action] || perm.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </FormCard>

        {/* ── Footer actions ── */}
        <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/staff/roles')}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isSaving} disabled={!name.trim()}>
            {isEditing ? 'Salvar alterações' : 'Criar perfil'}
          </Button>
        </div>
      </form>
    </div>
  );
}
