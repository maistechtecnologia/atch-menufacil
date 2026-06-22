import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, Check, ShoppingBag, AlertCircle, Lock, ChevronRight } from 'lucide-react';
import { useGetStorefrontProductQuery } from '@/api/customerApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addItem, openDrawer } from '@/store/slices/cartSlice';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import type { CartItemExtra } from '@/store/slices/cartSlice';

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ProductDetailSkeleton() {
  return (
    <div className="pb-44 animate-pulse">
      {/* Hero image */}
      <div className="w-full aspect-[4/3] skeleton-shimmer" />

      {/* Info block */}
      <div className="px-4 pt-5 space-y-3">
        <div className="h-6 rounded-full skeleton-shimmer w-3/4" />
        <div className="h-4 rounded-full skeleton-shimmer w-full" />
        <div className="h-4 rounded-full skeleton-shimmer w-5/6" />
        <div className="h-6 rounded-full skeleton-shimmer w-1/3 mt-2" />
      </div>

      {/* Variation section */}
      <div className="px-4 pt-8 space-y-3">
        <div className="h-4 rounded-full skeleton-shimmer w-1/2" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}

// ── Section header ────────────────────────────────────────────────────────────

function SectionHeader({
  title,
  subtitle,
  required,
}: {
  title: string;
  subtitle?: string;
  required?: boolean;
}) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold text-gray-900" style={{ letterSpacing: '-0.01em' }}>
          {title}
        </h3>
        {required && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-900 text-white text-[10px] font-bold">
            Obrigatório
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ProductDetail() {
  const { slug, productId } = useParams<{ slug: string; productId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const tenant = useAppSelector((state) => state.tenant.tenant);
  const isClosed = tenant && !tenant.is_open;

  const { data: product, isLoading } = useGetStorefrontProductQuery(
    { slug: slug!, productId: productId! },
    { skip: !slug || !productId },
  );

  const [selectedVariations, setSelectedVariations] = useState<Map<string, number>>(new Map());
  const [selectedExtras, setSelectedExtras] = useState<
    Map<string, { name: string; price: number }>
  >(new Map());
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [addedToCart, setAddedToCart] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [showErrors, setShowErrors] = useState(false);

  const minVariations = product?.min_variations ?? 0;
  const maxVariations = product?.max_variations ?? 0;
  const isMultiSelect = maxVariations > 1;
  const isSingleSelect = !isMultiSelect;
  const hasVariations = product?.variations && product.variations.length > 0;
  const isRequired = minVariations > 0;

  const totalSelectedParts = Array.from(selectedVariations.values()).reduce((a, b) => a + b, 0);

  // Auto-select first variation for single-select required
  useEffect(() => {
    if (product?.variations && product.variations.length > 0 && isSingleSelect && isRequired) {
      setSelectedVariations(new Map([[product.variations[0].id, 1]]));
    }
  }, [product, isSingleSelect, isRequired]);

  // Clear errors when user changes selections
  useEffect(() => {
    if (showErrors) {
      const newErrors = validate();
      if (newErrors.length === 0) {
        setErrors([]);
        setShowErrors(false);
      } else {
        setErrors(newErrors);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVariations.size, totalSelectedParts, selectedExtras.size]);

  const toggleVariation = (variationId: string) => {
    setSelectedVariations((prev) => {
      const next = new Map(prev);

      if (isSingleSelect) {
        if (next.has(variationId) && !isRequired) {
          next.clear();
        } else {
          next.clear();
          next.set(variationId, 1);
        }
      } else {
        if (next.has(variationId)) {
          next.delete(variationId);
        } else if (maxVariations === 0 || totalSelectedParts < maxVariations) {
          next.set(variationId, 1);
        }
      }

      return next;
    });
  };

  const incrementVariation = (variationId: string) => {
    setSelectedVariations((prev) => {
      const next = new Map(prev);
      const current = next.get(variationId) || 0;
      const total = Array.from(next.values()).reduce((a, b) => a + b, 0);
      if (maxVariations > 0 && total >= maxVariations) return prev;
      next.set(variationId, current + 1);
      return next;
    });
  };

  const decrementVariation = (variationId: string) => {
    setSelectedVariations((prev) => {
      const next = new Map(prev);
      const current = next.get(variationId) || 0;
      if (current <= 1) {
        next.delete(variationId);
      } else {
        next.set(variationId, current - 1);
      }
      return next;
    });
  };

  const getBasePrice = () => {
    if (!product) return 0;
    if (selectedVariations.size === 0) return Number(product.base_price);

    if (isMultiSelect && totalSelectedParts > 0) {
      const basePrice = Number(product.base_price);
      let maxVarPrice = 0;
      for (const [varId] of selectedVariations) {
        const variation = product.variations?.find((v: any) => v.id === varId);
        if (variation) {
          const p = Number(variation.price);
          if (p > maxVarPrice) maxVarPrice = p;
        }
      }
      return Math.max(basePrice, maxVarPrice);
    }

    const selectedPrices = product.variations
      ?.filter((v: any) => selectedVariations.has(v.id))
      .map((v: any) => Number(v.price)) || [];

    if (selectedPrices.length === 0) return Number(product.base_price);
    return selectedPrices[0];
  };

  const getExtrasTotal = () => {
    return Array.from(selectedExtras.values()).reduce(
      (sum, extra) => sum + Number(extra.price),
      0,
    );
  };

  const getTotalPrice = () => {
    return (getBasePrice() + getExtrasTotal()) * quantity;
  };

  const isSelectionIncomplete =
    hasVariations && isRequired && isMultiSelect && totalSelectedParts < minVariations;

  const toggleExtra = (extraId: string, name: string, price: number) => {
    setSelectedExtras((prev) => {
      const next = new Map(prev);
      if (next.has(extraId)) {
        next.delete(extraId);
      } else {
        next.set(extraId, { name, price });
      }
      return next;
    });
  };

  const validate = (): string[] => {
    const errs: string[] = [];

    if (hasVariations && isRequired) {
      if (isSingleSelect && selectedVariations.size === 0) {
        errs.push('Selecione uma opção');
      } else if (isMultiSelect) {
        if (totalSelectedParts < minVariations) {
          const falta = minVariations - totalSelectedParts;
          errs.push(
            `Escolha ${minVariations} ${minVariations === 1 ? 'sabor' : 'sabores'} para completar sua pizza. Falta${falta === 1 ? '' : 'm'} ${falta}.`,
          );
        }
      }
    }

    if (product?.extra_groups) {
      for (const group of product.extra_groups) {
        if (group.is_required) {
          const selectedInGroup = group.extras.filter((e: any) => selectedExtras.has(e.id)).length;
          if (selectedInGroup < (group.min_select || 1)) {
            errs.push(`Selecione pelo menos ${group.min_select || 1} item em "${group.name}"`);
          }
        }
      }
    }

    return errs;
  };

  const handleAddToCart = () => {
    if (!product) return;

    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setShowErrors(true);
      return;
    }

    setErrors([]);
    setShowErrors(false);

    const selected = product.variations?.filter((v: any) => selectedVariations.has(v.id)) || [];
    const variationId = selected[0]?.id || null;
    const variationIds = selected.length > 0 ? selected.map((v: any) => v.id) : undefined;

    let variationName: string | null = null;
    let variationQuantities: Record<string, number> | undefined;
    if (isMultiSelect && totalSelectedParts > 0) {
      variationName = selected
        .map((v: any) => {
          const qty = selectedVariations.get(v.id) || 1;
          return `${qty}/${totalSelectedParts} ${v.name}`;
        })
        .join(' / ');
      variationQuantities = Object.fromEntries(selectedVariations);
    } else {
      variationName = selected.map((v: any) => v.name).join(' / ') || null;
    }

    const extras: CartItemExtra[] = Array.from(selectedExtras.values());

    dispatch(
      addItem({
        product_id: product.id,
        product_name: product.name,
        product_image: product.image_url || product.category?.image_url,
        variation_id: variationId,
        variation_ids: variationIds,
        variation_name: variationName,
        variation_quantities: variationQuantities,
        unit_price: getBasePrice(),
        quantity,
        extras,
        notes: notes.trim() || undefined,
      }),
    );

    setAddedToCart(true);
    setTimeout(() => {
      setAddedToCart(false);
      dispatch(openDrawer());
    }, 800);
  };

  // ── Loading ──
  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  // ── Not found ──
  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center py-32 px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
          <ShoppingBag className="w-7 h-7 text-gray-300" />
        </div>
        <p className="text-base font-semibold text-gray-700">Produto não encontrado</p>
        <p className="text-sm text-gray-400 mt-1">
          Ele pode ter sido removido do cardápio.
        </p>
        <button
          onClick={() => navigate(`/${slug}/menu`)}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all duration-200 active:scale-95"
          style={{ backgroundColor: 'var(--tenant-primary)' }}
        >
          Voltar ao cardápio
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const progressPct = maxVariations > 0
    ? Math.min(100, (totalSelectedParts / maxVariations) * 100)
    : 0;
  const progressMet = totalSelectedParts >= minVariations;

  // ── Full render ──
  return (
    <div className="pb-44">

      {/* ── Hero image with overlaid back button ── */}
      <div className="relative">
        <div
          className={cn(
            'w-full aspect-[4/3] overflow-hidden',
            isClosed && 'grayscale',
          )}
        >
          {product.image_url || product.category?.image_url ? (
            <img
              src={product.image_url || product.category?.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-white/60 text-7xl font-bold select-none"
              style={{
                background: isClosed
                  ? 'linear-gradient(135deg, #9ca3af, #6b7280)'
                  : 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
              }}
            >
              {product.name.charAt(0)}
            </div>
          )}

          {/* Bottom fade for readability */}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
        </div>

        {/* Back button — frosted pill over the image */}
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="absolute top-4 left-4 z-10 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm shadow-md flex items-center justify-center transition-all duration-200 hover:bg-white active:scale-95"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>

        {/* Closed overlay */}
        {isClosed && (
          <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl px-5 py-3 shadow-lg flex items-center gap-3">
              <Lock className="w-5 h-5 text-gray-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-gray-800">Estabelecimento fechado</p>
                {tenant?.next_open_label && (
                  <p className="text-xs text-gray-500 mt-0.5">Abre {tenant.next_open_label}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Product identity ── */}
      <div className="px-4 pt-5 pb-1">
        <h1
          className="text-xl font-extrabold text-gray-900 leading-tight"
          style={{ letterSpacing: '-0.02em' }}
        >
          {product.name}
        </h1>
        {product.description && (
          <p className="text-sm text-gray-500 mt-2 leading-relaxed max-w-prose">
            {product.description}
          </p>
        )}
        <p
          className="text-xl font-extrabold mt-3"
          style={{ color: 'var(--tenant-primary)' }}
        >
          {formatPrice(getBasePrice())}
        </p>
      </div>

      {/* ── Variations ── */}
      {hasVariations && (
        <section className="px-4 pt-6">
          <SectionHeader
            title={isMultiSelect ? 'Escolha suas opções' : 'Escolha uma opção'}
            required={isRequired}
            subtitle={
              isMultiSelect
                ? minVariations === maxVariations
                  ? `Escolha exatamente ${maxVariations} ${maxVariations === 1 ? 'sabor' : 'sabores'}`
                  : minVariations > 0
                    ? `Escolha de ${minVariations} a ${maxVariations} sabores`
                    : `Até ${maxVariations} sabores`
                : undefined
            }
          />

          {/* Progress bar for multi-select */}
          {isMultiSelect && (
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: progressMet
                        ? 'var(--tenant-primary)'
                        : '#f59e0b',
                    }}
                  />
                </div>
                <span
                  className={cn(
                    'text-xs font-bold tabular-nums',
                    progressMet ? 'text-gray-700' : 'text-amber-600',
                  )}
                >
                  {totalSelectedParts}/{maxVariations}
                </span>
              </div>
              {!progressMet && totalSelectedParts > 0 && (
                <p className="text-xs text-amber-600 mt-1.5 font-medium">
                  Falta{minVariations - totalSelectedParts === 1 ? '' : 'm'}{' '}
                  {minVariations - totalSelectedParts}{' '}
                  {minVariations - totalSelectedParts === 1 ? 'parte' : 'partes'} para completar
                </p>
              )}
              {progressMet && totalSelectedParts === maxVariations && (
                <p className="text-xs mt-1.5 font-medium" style={{ color: 'var(--tenant-primary)' }}>
                  Seleção completa
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            {product.variations.map((variation: any) => {
              const isSelected = selectedVariations.has(variation.id);
              const varQty = selectedVariations.get(variation.id) || 0;
              const canAdd = maxVariations === 0 || totalSelectedParts < maxVariations;

              if (isMultiSelect) {
                return (
                  <div
                    key={variation.id}
                    className={cn(
                      'flex items-center justify-between px-4 py-3.5 rounded-xl border-2 transition-all duration-200',
                      isSelected
                        ? 'bg-[var(--tenant-primary)]/5'
                        : 'border-gray-100 bg-white',
                    )}
                    style={isSelected ? { borderColor: 'var(--tenant-primary)' } : {}}
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-semibold text-gray-800">{variation.name}</span>
                      <span className="text-xs text-gray-400 ml-2">{formatPrice(variation.price)}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isSelected && (
                        <button
                          type="button"
                          onClick={() => decrementVariation(variation.id)}
                          className="w-8 h-8 rounded-full border-2 border-gray-200 flex items-center justify-center transition-colors hover:border-gray-300 active:scale-90"
                          aria-label={`Remover uma parte de ${variation.name}`}
                        >
                          <Minus className="w-3 h-3 text-gray-600" />
                        </button>
                      )}
                      <span
                        className={cn(
                          'w-6 text-center text-sm font-bold tabular-nums',
                          isSelected ? 'text-gray-900' : 'text-gray-300',
                        )}
                      >
                        {varQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => incrementVariation(variation.id)}
                        disabled={!canAdd}
                        aria-label={`Adicionar uma parte de ${variation.name}`}
                        className={cn(
                          'w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-200',
                          canAdd
                            ? 'hover:bg-[var(--tenant-primary)]/10 active:scale-90'
                            : 'border-gray-200 text-gray-300 cursor-not-allowed',
                        )}
                        style={canAdd ? { borderColor: 'var(--tenant-primary)', color: 'var(--tenant-primary)' } : {}}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              }

              // Single-select: radio behavior
              return (
                <label
                  key={variation.id}
                  className={cn(
                    'flex items-center justify-between px-4 py-3.5 rounded-xl border-2 cursor-pointer transition-all duration-200 select-none',
                    isSelected
                      ? 'bg-[var(--tenant-primary)]/5'
                      : 'border-gray-100 bg-white hover:border-gray-200',
                  )}
                  style={isSelected ? { borderColor: 'var(--tenant-primary)' } : {}}
                >
                  <div className="flex items-center gap-3">
                    {/* Radio dot */}
                    <div
                      className={cn(
                        'w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-colors flex-shrink-0',
                        isSelected ? '' : 'border-gray-300',
                      )}
                      style={isSelected ? { borderColor: 'var(--tenant-primary)', backgroundColor: 'var(--tenant-primary)' } : {}}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                    </div>
                    <span className="text-sm font-semibold text-gray-800">{variation.name}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-700">{formatPrice(variation.price)}</span>
                  <input
                    type="radio"
                    name="variation"
                    value={variation.id}
                    checked={isSelected}
                    onChange={() => toggleVariation(variation.id)}
                    className="sr-only"
                  />
                </label>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Extra groups ── */}
      {product.extra_groups &&
        product.extra_groups.length > 0 &&
        product.extra_groups.map((group: any) => (
          <section key={group.id} className="px-4 pt-7">
            <SectionHeader
              title={group.name}
              required={group.is_required}
              subtitle={
                group.is_required
                  ? `Selecione de ${group.min_select} a ${group.max_select}`
                  : `Até ${group.max_select} ${group.max_select === 1 ? 'item' : 'itens'}`
              }
            />
            <div className="space-y-2">
              {group.extras.map((extra: any) => {
                const isSelected = selectedExtras.has(extra.id);
                return (
                  <label
                    key={extra.id}
                    className={cn(
                      'flex items-center justify-between px-4 py-3.5 rounded-xl border-2 cursor-pointer transition-all duration-200 select-none',
                      isSelected
                        ? 'bg-[var(--tenant-primary)]/5'
                        : 'border-gray-100 bg-white hover:border-gray-200',
                    )}
                    style={isSelected ? { borderColor: 'var(--tenant-primary)' } : {}}
                  >
                    <div className="flex items-center gap-3">
                      {/* Checkbox square */}
                      <div
                        className={cn(
                          'w-4.5 h-4.5 rounded-md border-2 flex items-center justify-center transition-colors flex-shrink-0',
                          isSelected ? '' : 'border-gray-300 bg-white',
                        )}
                        style={isSelected ? { borderColor: 'var(--tenant-primary)', backgroundColor: 'var(--tenant-primary)' } : {}}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{extra.name}</span>
                    </div>
                    <span className="text-sm font-medium text-gray-500">
                      +{formatPrice(extra.price)}
                    </span>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleExtra(extra.id, extra.name, extra.price)}
                      className="sr-only"
                    />
                  </label>
                );
              })}
            </div>
          </section>
        ))}

      {/* ── Observation / Notes ── */}
      <section className="px-4 pt-7">
        <SectionHeader
          title="Observação"
          subtitle="Alguma preferência ou restrição alimentar?"
        />
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ex: sem cebola, bem passado…"
          maxLength={200}
          rows={2}
          className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 text-sm text-gray-700 resize-none transition-all duration-200 outline-none focus:border-[var(--tenant-primary)] focus:ring-2 focus:ring-[var(--tenant-primary)]/10 placeholder:text-gray-400"
        />
        <p className="text-right text-xs text-gray-300 mt-1 tabular-nums">
          {notes.length}/200
        </p>
      </section>

      {/* ── Quantity ── */}
      <section className="px-4 pt-6 pb-2">
        <SectionHeader title="Quantidade" />
        <div className="inline-flex items-center gap-4 bg-white border-2 border-gray-100 rounded-xl px-4 py-2.5">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            disabled={quantity <= 1}
            aria-label="Diminuir quantidade"
            className="w-8 h-8 rounded-lg border-2 border-gray-200 flex items-center justify-center transition-all duration-200 hover:border-gray-300 active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Minus className="w-3.5 h-3.5 text-gray-600" />
          </button>
          <span className="text-lg font-extrabold text-gray-900 w-8 text-center tabular-nums">
            {quantity}
          </span>
          <button
            onClick={() => setQuantity(quantity + 1)}
            aria-label="Aumentar quantidade"
            className="w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-all duration-200 active:scale-90"
            style={{ borderColor: 'var(--tenant-primary)', color: 'var(--tenant-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* ── Sticky bottom bar ── */}
      <div className="fixed bottom-16 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-100/80">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-2">

          {/* Validation error */}
          {showErrors && errors.length > 0 && (
            <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                {errors.map((error, i) => (
                  <p key={i} className="text-xs text-red-600 font-medium">
                    {error}
                  </p>
                ))}
              </div>
            </div>
          )}

          {isClosed ? (
            /* Store closed state */
            <div className="w-full text-center px-6 py-3.5 rounded-xl bg-gray-100 text-gray-500 font-semibold text-sm">
              <p className="font-bold">Loja fechada</p>
              {tenant?.next_open_label && (
                <p className="text-xs font-medium mt-0.5 text-gray-400">
                  Abre {tenant.next_open_label}
                </p>
              )}
            </div>
          ) : addedToCart ? (
            /* Success state */
            <div
              className="w-full flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-white font-bold text-sm transition-all duration-200"
              style={{ backgroundColor: '#16a34a' }}
            >
              <Check className="w-5 h-5" />
              Adicionado à sacola!
            </div>
          ) : (
            /* CTA: quantity stepper + add button in one bar */
            <button
              onClick={handleAddToCart}
              disabled={isSelectionIncomplete}
              className={cn(
                'w-full flex items-center justify-between px-5 py-3.5 rounded-xl text-white font-bold text-sm transition-all duration-200 active:scale-[0.98]',
                isSelectionIncomplete
                  ? 'cursor-not-allowed'
                  : 'hover:brightness-95',
              )}
              style={{
                backgroundColor: isSelectionIncomplete
                  ? '#d1d5db'
                  : 'var(--tenant-primary)',
              }}
              aria-disabled={isSelectionIncomplete}
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="w-4.5 h-4.5" />
                {isSelectionIncomplete
                  ? `Faltam ${minVariations - totalSelectedParts} ${minVariations - totalSelectedParts === 1 ? 'sabor' : 'sabores'}`
                  : `Adicionar${quantity > 1 ? ` ${quantity} itens` : ''}`}
              </span>
              <span className="font-extrabold">
                {isSelectionIncomplete ? '—' : formatPrice(getTotalPrice())}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
