import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Save,
  AlertCircle,
  Eye,
  Palette,
  Type,
  Image as ImageIcon,
  Plus,
  X,
  Store,
  ShoppingCart,
} from 'lucide-react';
import { useGetTenantBySlugQuery, useUpdateTenantMutation } from '@/api/adminApi';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { useNotify } from '@/hooks/useNotify';
import { setTenantSlug } from '@/store/slices/adminAuthSlice';
import { customizationSchema, type CustomizationFormData } from '@/schemas/admin/customizationSchema';
import { FormField } from '@/components/ui/FormField';
import { FormCard } from '@/components/ui/FormCard';
import { Input } from '@/components/ui/Input';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { SettingsPageSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';

// Default green brand color — replaces old orange default
const DEFAULT_PRIMARY = '#16A34A';

const PRESET_COLORS = [
  '#16A34A', '#15803D', '#065F46', '#047857',
  '#0369A1', '#1D4ED8', '#7C3AED', '#9333EA',
  '#DB2777', '#DC2626', '#D97706', '#374151',
];

function buildGradientCSS(colors: (string | null)[]): string {
  const valid = colors.filter(Boolean) as string[];
  if (valid.length <= 1) return valid[0] || DEFAULT_PRIMARY;
  if (valid.length === 2) return `linear-gradient(135deg, ${valid[0]}, ${valid[1]})`;
  return `linear-gradient(135deg, ${valid[0]}, ${valid[1]}, ${valid[2]})`;
}

export default function Customization() {
  const notify = useNotify();
  const dispatch = useAppDispatch();
  const tenantSlug = useAppSelector((state) => state.adminAuth.tenantSlug);
  const { data: tenant, isLoading } = useGetTenantBySlugQuery(tenantSlug!, { skip: !tenantSlug });
  const [updateTenant, { isLoading: isSaving, error: updateError }] = useUpdateTenantMutation();

  const [slugError, setSlugError] = useState('');
  const [activeColorPicker, setActiveColorPicker] = useState<'primary' | 'secondary' | 'accent'>('primary');

  const { control, handleSubmit, reset, watch, setValue } = useForm<CustomizationFormData>({
    resolver: zodResolver(customizationSchema),
    defaultValues: {
      name: '',
      slug: '',
      primaryColor: DEFAULT_PRIMARY,
      secondaryColor: null,
      accentColor: null,
      logoUrl: null,
      bannerUrl: null,
    },
  });

  const watchedName = watch('name');
  const watchedSlug = watch('slug');
  const watchedPrimary = watch('primaryColor');
  const watchedSecondary = watch('secondaryColor');
  const watchedAccent = watch('accentColor');
  const watchedLogo = watch('logoUrl');
  const watchedBanner = watch('bannerUrl');

  const allColors = [watchedPrimary, watchedSecondary, watchedAccent];
  const activeColors = allColors.filter(Boolean) as string[];
  const gradientCSS = buildGradientCSS(allColors);
  const hasMultipleColors = activeColors.length > 1;

  useEffect(() => {
    if (tenant) {
      reset({
        name: tenant.name ?? '',
        slug: tenant.slug ?? '',
        primaryColor: tenant.primaryColor ?? DEFAULT_PRIMARY,
        secondaryColor: tenant.secondaryColor ?? null,
        accentColor: tenant.accentColor ?? null,
        logoUrl: tenant.logoUrl ?? null,
        bannerUrl: tenant.bannerUrl ?? null,
      });
    }
  }, [tenant, reset]);

  const handleSlugChange = (value: string) => {
    const sanitized = value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    setValue('slug', sanitized);
    setSlugError('');
    if (sanitized.length > 0 && sanitized.length < 3) {
      setSlugError('O slug deve ter pelo menos 3 caracteres.');
    }
  };

  const onSubmit = async (data: CustomizationFormData) => {
    if (!tenant) return;
    if (data.slug.length < 3) {
      setSlugError('O slug deve ter pelo menos 3 caracteres.');
      return;
    }

    try {
      await updateTenant({
        id: tenant.id,
        data: {
          name: data.name,
          slug: data.slug,
          primaryColor: data.primaryColor,
          secondaryColor: data.secondaryColor || null,
          accentColor: data.accentColor || null,
          logoUrl: data.logoUrl || null,
          bannerUrl: data.bannerUrl || null,
        },
      }).unwrap();

      if (data.slug !== tenantSlug) {
        dispatch(setTenantSlug(data.slug));
      }

      notify.success('Personalização salva com sucesso!');
    } catch (err: any) {
      const msg = err?.data?.message || '';
      if (msg.toLowerCase().includes('slug')) {
        setSlugError('Este slug já está em uso. Escolha outro.');
      }
      notify.error(msg || 'Erro ao salvar personalização.');
    }
  };

  const handleSetColor = (color: string) => {
    if (activeColorPicker === 'primary') setValue('primaryColor', color);
    else if (activeColorPicker === 'secondary') setValue('secondaryColor', color);
    else if (activeColorPicker === 'accent') setValue('accentColor', color);
  };

  const getActivePickerValue = () => {
    if (activeColorPicker === 'primary') return watchedPrimary;
    if (activeColorPicker === 'secondary') return watchedSecondary || '#000000';
    return watchedAccent || '#000000';
  };

  if (isLoading) return <SettingsPageSkeleton />;

  const customerBase =
    (window as any).__RUNTIME_CONFIG__?.CUSTOMER_URL ||
    'https://app-menufacil.maistechtecnologia.com.br';
  const storeUrl = `${customerBase}/${watchedSlug}`;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Personalização"
        description="Configure a identidade visual do seu restaurante na vitrine."
        actions={
          <Button onClick={handleSubmit(onSubmit)} loading={isSaving}>
            <Save className="w-4 h-4" />
            Salvar alterações
          </Button>
        }
      />

      {!!updateError && !slugError && (
        <ErrorAlert message="Erro ao salvar personalização. Tente novamente." />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* ── Left: form sections ── */}
        <div className="lg:col-span-3 space-y-5">

          {/* ── Section 1: Identidade ── */}
          <FormCard>
            <div className="flex items-center gap-2.5 pb-1">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Type className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Identidade</h2>
                <p className="text-xs text-muted-foreground">Nome e endereço público do restaurante</p>
              </div>
            </div>

            <FormField control={control} name="name" label="Nome do restaurante" required>
              {(field) => <Input {...field} placeholder="Ex: Pizzaria do Zé" />}
            </FormField>

            {/* Slug field — custom layout */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground leading-none">
                URL pública{' '}
                <span className="text-muted-foreground font-normal">(slug)</span>
              </label>
              <div className="flex items-stretch">
                <span className="inline-flex items-center px-3 bg-muted border border-r-0 border-input rounded-l-xl text-sm text-muted-foreground select-none whitespace-nowrap">
                  menufacil.com/
                </span>
                <Input
                  value={watchedSlug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  className={cn(
                    'rounded-l-none',
                    slugError && 'border-destructive focus:ring-destructive',
                  )}
                  placeholder="meu-restaurante"
                />
              </div>
              {slugError ? (
                <p className="text-xs text-destructive flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  {slugError}
                </p>
              ) : watchedSlug ? (
                <p className="text-xs text-muted-foreground truncate">
                  Vitrine em:{' '}
                  <span className="font-mono text-foreground/70">{storeUrl}</span>
                </p>
              ) : null}
            </div>
          </FormCard>

          {/* ── Section 2: Cores ── */}
          <FormCard>
            <div className="flex items-center gap-2.5 pb-1">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Palette className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Cores da marca</h2>
                <p className="text-xs text-muted-foreground">
                  Adicione até 3 cores para criar um gradiente personalizado
                </p>
              </div>
            </div>

            {/* Gradient preview bar */}
            {hasMultipleColors && (
              <div
                className="h-10 rounded-xl border border-border/60 transition-all duration-300"
                style={{ background: gradientCSS }}
              />
            )}

            {/* Color slot buttons */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Primary — always present */}
              <ColorSlotButton
                label="Principal"
                color={watchedPrimary}
                isActive={activeColorPicker === 'primary'}
                onClick={() => setActiveColorPicker('primary')}
              />

              {/* Secondary */}
              {watchedSecondary ? (
                <ColorSlotButton
                  label="Secundária"
                  color={watchedSecondary}
                  isActive={activeColorPicker === 'secondary'}
                  onClick={() => setActiveColorPicker('secondary')}
                  onRemove={() => {
                    setValue('secondaryColor', null);
                    setValue('accentColor', null);
                    setActiveColorPicker('primary');
                  }}
                />
              ) : (
                <AddColorButton
                  label="2ª cor"
                  onClick={() => {
                    setValue('secondaryColor', '#065F46');
                    setActiveColorPicker('secondary');
                  }}
                />
              )}

              {/* Accent — only when secondary exists */}
              {watchedSecondary && (
                watchedAccent ? (
                  <ColorSlotButton
                    label="Destaque"
                    color={watchedAccent}
                    isActive={activeColorPicker === 'accent'}
                    onClick={() => setActiveColorPicker('accent')}
                    onRemove={() => {
                      setValue('accentColor', null);
                      setActiveColorPicker('primary');
                    }}
                  />
                ) : (
                  <AddColorButton
                    label="3ª cor"
                    onClick={() => {
                      setValue('accentColor', '#D97706');
                      setActiveColorPicker('accent');
                    }}
                  />
                )
              )}
            </div>

            {/* Active color picker */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-foreground leading-none">
                {activeColorPicker === 'primary'
                  ? 'Cor principal'
                  : activeColorPicker === 'secondary'
                    ? 'Cor secundária'
                    : 'Cor de destaque'}
              </label>

              {/* Swatches */}
              <div className="grid grid-cols-6 gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleSetColor(color)}
                    title={color}
                    className={cn(
                      'w-full aspect-square rounded-xl border-2 transition-all duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      getActivePickerValue() === color
                        ? 'border-foreground ring-2 ring-offset-2 ring-foreground/20'
                        : 'border-transparent',
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              {/* Native picker + hex input */}
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={getActivePickerValue()}
                  onChange={(e) => handleSetColor(e.target.value)}
                  className="w-11 h-11 rounded-xl border border-input cursor-pointer p-1 bg-background flex-shrink-0"
                />
                <Input
                  value={getActivePickerValue()}
                  onChange={(e) => handleSetColor(e.target.value)}
                  className="flex-1 font-mono text-sm"
                  placeholder={DEFAULT_PRIMARY}
                />
              </div>
            </div>
          </FormCard>

          {/* ── Section 3: Imagens ── */}
          <FormCard>
            <div className="flex items-center gap-2.5 pb-1">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <ImageIcon className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">Logo e capa</h2>
                <p className="text-xs text-muted-foreground">
                  Imagens exibidas na vitrine do restaurante
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField control={control} name="logoUrl" label="Logo">
                {(field) => (
                  <ImageUpload value={field.value} onChange={field.onChange} className="h-32" />
                )}
              </FormField>

              <FormField control={control} name="bannerUrl" label="Banner / Capa">
                {(field) => (
                  <ImageUpload value={field.value} onChange={field.onChange} className="h-32" />
                )}
              </FormField>
            </div>
          </FormCard>

          {/* ── Footer actions ── */}
          <div className="flex items-center justify-end gap-2.5 pt-1 pb-6">
            <Button
              type="button"
              variant="secondary"
              onClick={() => reset()}
            >
              Descartar alterações
            </Button>
            <Button onClick={handleSubmit(onSubmit)} loading={isSaving}>
              <Save className="w-4 h-4" />
              Salvar alterações
            </Button>
          </div>
        </div>

        {/* ── Right: live preview ── */}
        <div className="lg:col-span-2">
          <div className="sticky top-6">
            <FormCard>
              <div className="flex items-center gap-2.5 pb-1">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Eye className="w-3.5 h-3.5 text-primary" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground leading-tight">
                    Pré-visualização
                  </h2>
                  <p className="text-xs text-muted-foreground">Vitrine do cliente</p>
                </div>
              </div>

              {/* Phone shell */}
              <div className="mx-auto w-full max-w-[260px]">
                <div className="rounded-[28px] border-[3px] border-gray-800 bg-gray-800 overflow-hidden shadow-xl">
                  {/* Status bar */}
                  <div className="bg-gray-900 px-4 py-1.5 flex items-center justify-between">
                    <span className="text-white/90 text-[10px] font-semibold tracking-tight">9:41</span>
                    <div className="flex items-center gap-0.5">
                      <div className="w-3 h-1.5 bg-white/70 rounded-sm" />
                      <div className="w-3 h-1.5 bg-white/70 rounded-sm" />
                      <div className="w-4 h-2 bg-white/70 rounded-sm" />
                    </div>
                  </div>

                  <div className="bg-white overflow-hidden">
                    {/* Banner / header area */}
                    <div
                      className="h-28 relative overflow-hidden"
                      style={
                        watchedBanner
                          ? {
                              backgroundImage: `url(${watchedBanner})`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }
                          : {
                              background: hasMultipleColors
                                ? gradientCSS
                                : `linear-gradient(150deg, ${watchedPrimary}ee, ${watchedPrimary}99)`,
                            }
                      }
                    >
                      {/* Scrim */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />

                      {/* Restaurant header */}
                      <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5 flex items-end gap-2">
                        {watchedLogo ? (
                          <img
                            src={watchedLogo}
                            alt=""
                            className="w-10 h-10 rounded-xl object-cover border-2 border-white shadow-sm flex-shrink-0"
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center border-2 border-white shadow-sm flex-shrink-0"
                            style={{
                              background: hasMultipleColors ? gradientCSS : watchedPrimary,
                            }}
                          >
                            <Store className="w-4 h-4 text-white" />
                          </div>
                        )}
                        <div className="min-w-0 pb-0.5">
                          <p className="text-white text-[11px] font-bold leading-snug drop-shadow truncate">
                            {watchedName || 'Meu Restaurante'}
                          </p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                            <p className="text-white/85 text-[9px] drop-shadow">Aberto agora</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Category pills */}
                    <div className="px-3 pt-2.5 flex gap-1.5 overflow-hidden">
                      {['Populares', 'Pizzas', 'Bebidas'].map((cat, i) => (
                        <span
                          key={cat}
                          className="px-2.5 py-1 rounded-full text-[9px] font-semibold whitespace-nowrap"
                          style={
                            i === 0
                              ? {
                                  background: hasMultipleColors ? gradientCSS : watchedPrimary,
                                  color: 'white',
                                }
                              : { backgroundColor: '#F3F4F6', color: '#6B7280' }
                          }
                        >
                          {cat}
                        </span>
                      ))}
                    </div>

                    {/* Product list */}
                    <div className="px-3 py-2 space-y-1.5">
                      {[
                        { name: 'Margherita', price: 'R$ 39,90', desc: 'Molho, mozzarella, manjericão' },
                        { name: 'Calabresa', price: 'R$ 42,90', desc: 'Molho, calabresa, cebola' },
                        { name: 'Portuguesa', price: 'R$ 45,90', desc: 'Molho, ovo, presunto, ervilha' },
                      ].map((product) => (
                        <div
                          key={product.name}
                          className="flex items-center gap-2 p-2 rounded-lg border border-gray-100 bg-white"
                        >
                          <div className="w-9 h-9 rounded-lg bg-gray-100 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-semibold text-gray-900 truncate leading-tight">
                              {product.name}
                            </p>
                            <p className="text-[8px] text-gray-400 truncate leading-tight mt-0.5">
                              {product.desc}
                            </p>
                            <p
                              className="text-[10px] font-bold mt-0.5"
                              style={{ color: watchedPrimary }}
                            >
                              {product.price}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0 shadow-sm"
                            style={{
                              background: hasMultipleColors ? gradientCSS : watchedPrimary,
                            }}
                            tabIndex={-1}
                          >
                            +
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Cart bar */}
                    <div className="px-3 pb-3">
                      <div
                        className="py-2 rounded-xl flex items-center justify-center gap-2 shadow-sm"
                        style={{
                          background: hasMultipleColors ? gradientCSS : watchedPrimary,
                        }}
                      >
                        <ShoppingCart className="w-3 h-3 text-white" />
                        <span className="text-white text-[10px] font-bold">Ver Carrinho · R$ 82,80</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-center text-[11px] text-muted-foreground">
                Visualização aproximada da vitrine
              </p>
            </FormCard>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────

function ColorSlotButton({
  label,
  color,
  isActive,
  onClick,
  onRemove,
}: {
  label: string;
  color: string;
  isActive: boolean;
  onClick: () => void;
  onRemove?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        isActive
          ? 'border-foreground/60 shadow-sm bg-muted/30'
          : 'border-border hover:border-border/80',
      )}
    >
      <div
        className="w-7 h-7 rounded-lg border border-border/40 flex-shrink-0"
        style={{ backgroundColor: color }}
      />
      <div className="text-left">
        <span className="text-xs font-medium text-foreground block leading-tight">{label}</span>
        <span className="text-[10px] text-muted-foreground font-mono leading-tight">{color}</span>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-1 p-0.5 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          aria-label={`Remover cor ${label.toLowerCase()}`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </button>
  );
}

function AddColorButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 rounded-xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
    >
      <div className="w-7 h-7 rounded-lg border-2 border-dashed border-border flex items-center justify-center flex-shrink-0">
        <Plus className="w-3.5 h-3.5 text-muted-foreground" />
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </button>
  );
}
