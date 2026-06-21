import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, ChefHat, ShieldCheck, BarChart3, TrendingUp } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import { loginSchema, type LoginFormData } from '@/schemas/admin/loginSchema';
import { useAdminLoginMutation } from '@/api/adminApi';
import { adminLogin } from '@/store/slices/adminAuthSlice';
import { useAppDispatch } from '@/store/hooks';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useAdminLoginMutation();
  const notify = useNotify();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const { control, handleSubmit } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setError('');
    setFieldErrors({});

    try {
      const result = await login(data).unwrap();

      const { user, tenant_slug, modules, plan, permissions, access_token } = result;

      dispatch(
        adminLogin({
          user,
          tenantSlug: tenant_slug,
          modules: modules || [],
          permissions: permissions || [],
          plan: plan || null,
          accessToken: access_token,
        }),
      );

      notify.success('Login realizado com sucesso!');
      navigate('/admin');
    } catch (err: any) {
      const message =
        err?.data?.message || 'Erro ao fazer login. Verifique suas credenciais.';
      setError(message);
      notify.error(message);

      // Parse field-level errors from API response
      if (err?.data?.errors && Array.isArray(err.data.errors)) {
        const errors: Record<string, string> = {};
        for (const e of err.data.errors) {
          if (e.field && e.message) {
            errors[e.field] = e.message;
          }
        }
        setFieldErrors(errors);
      } else if (err?.data?.message && Array.isArray(err.data.message)) {
        // class-validator returns array of messages
        const errors: Record<string, string> = {};
        for (const msg of err.data.message) {
          if (typeof msg === 'string') {
            if (msg.toLowerCase().includes('email') || msg.toLowerCase().includes('e-mail')) {
              errors.email = msg;
            } else if (msg.toLowerCase().includes('senha') || msg.toLowerCase().includes('password')) {
              errors.password = msg;
            }
          }
        }
        setFieldErrors(errors);
      }
    }
  };

  const features = [
    { icon: ChefHat, label: 'Cardápio digital completo' },
    { icon: ShieldCheck, label: 'Controle de equipe e permissões' },
    { icon: BarChart3, label: 'Relatórios e insights em tempo real' },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      {/* ===== Branding panel (desktop) ===== */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-primary via-primary to-primary-700 text-primary-foreground">
        {/* decorative shapes */}
        <div className="absolute inset-0 opacity-[0.12] pointer-events-none">
          <div className="absolute -top-16 -left-10 w-80 h-80 rounded-full bg-white blur-2xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-white blur-3xl" />
        </div>

        {/* brand */}
        <div className="relative z-10 flex items-center gap-3">
          <img src="/logo-icon.png" alt="MenuFácil" className="w-11 h-11 rounded-xl shadow-sm" />
          <span className="text-2xl font-extrabold tracking-tight">MenuFácil</span>
        </div>

        {/* center content */}
        <div className="relative z-10 space-y-8 max-w-md">
          <div>
            <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight">
              Gerencie seu restaurante com facilidade
            </h2>
            <p className="mt-4 text-lg text-primary-foreground/80">
              Pedidos, cardápio, entregas e relatórios — tudo numa plataforma só.
            </p>
          </div>

          {/* glass stat preview (echoes the landing) */}
          <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary-foreground/70">
                Vendas hoje
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-foreground/90">
                <TrendingUp className="w-3.5 h-3.5" /> +27%
              </span>
            </div>
            <div className="mt-1 text-3xl font-extrabold tracking-tight">R$ 3.480</div>
            <div className="mt-3 flex gap-3">
              <div className="flex-1 rounded-xl bg-white/10 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-primary-foreground/70">Pedidos</div>
                <div className="text-lg font-bold">52</div>
              </div>
              <div className="flex-1 rounded-xl bg-white/10 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-primary-foreground/70">Ticket médio</div>
                <div className="text-lg font-bold">R$ 66</div>
              </div>
            </div>
          </div>

          {/* trust rows */}
          <div className="space-y-3">
            {features.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 backdrop-blur-sm shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium text-primary-foreground/90">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-sm text-primary-foreground/60">
          MenuFácil &copy; {new Date().getFullYear()}. Todos os direitos reservados.
        </p>
      </div>

      {/* ===== Login form ===== */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* mobile brand */}
          <div className="flex lg:hidden items-center justify-center gap-2.5 mb-8">
            <img src="/logo-icon.png" alt="MenuFácil" className="w-10 h-10 rounded-xl" />
            <span className="text-xl font-extrabold tracking-tight text-foreground">MenuFácil</span>
          </div>

          <div className="bg-card rounded-2xl shadow-xl border border-border p-8">
            <div className="mb-8">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                Bem-vindo de volta 👋
              </h1>
              <p className="text-muted-foreground mt-1.5">Acesse o painel administrativo</p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <FormField control={control} name="email" label="E-mail" required>
                {(field) => (
                  <>
                    <Input
                      {...field}
                      type="email"
                      placeholder="admin@exemplo.com"
                    />
                    {fieldErrors.email && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.email}</p>
                    )}
                  </>
                )}
              </FormField>

              <FormField control={control} name="password" label="Senha" required>
                {(field) => (
                  <>
                    <PasswordInput
                      {...field}
                      placeholder="Sua senha"
                    />
                    {fieldErrors.password && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.password}</p>
                    )}
                  </>
                )}
              </FormField>

              <Button
                type="submit"
                loading={isLoading}
                className="w-full"
                size="lg"
              >
                <LogIn className="w-5 h-5" />
                Entrar
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-muted-foreground mt-6 lg:hidden">
            MenuFácil &copy; {new Date().getFullYear()}. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </div>
  );
}
