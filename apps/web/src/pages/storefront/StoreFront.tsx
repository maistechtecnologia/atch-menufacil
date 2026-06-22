import { Link, useParams } from 'react-router-dom';
import {
  ChevronRight,
  Bike,
  ArrowRight,
  Lock,
  Timer,
  MapPin,
  UtensilsCrossed,
} from 'lucide-react';
import { useGetStorefrontProductsQuery, useGetStorefrontCategoriesQuery } from '@/api/customerApi';
import { useAppSelector } from '@/store/hooks';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';

// ── Skeleton components ───────────────────────────────────────────────────────

function StoreHeaderSkeleton() {
  return (
    <div>
      <div className="h-36 skeleton-shimmer" />
      <div className="mx-4 -mt-10 bg-white rounded-2xl p-4 shadow-md border border-gray-100/80">
        <div className="flex gap-3 items-start">
          <div className="w-14 h-14 rounded-xl skeleton-shimmer shrink-0 -mt-7" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-4 rounded-full skeleton-shimmer w-2/3" />
            <div className="h-3 rounded-full skeleton-shimmer w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CategorySkeleton() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex-shrink-0 flex flex-col items-center gap-2">
          <div className="w-20 h-20 rounded-2xl skeleton-shimmer" />
          <div className="w-16 h-2.5 rounded-full skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
      <div className="aspect-square skeleton-shimmer" />
      <div className="p-3 space-y-2">
        <div className="h-3.5 rounded-full skeleton-shimmer w-3/4" />
        <div className="h-3 rounded-full skeleton-shimmer w-full" />
        <div className="h-4 rounded-full skeleton-shimmer w-1/3 mt-1" />
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function StoreFront() {
  const { slug } = useParams<{ slug: string }>();
  const tenant = useAppSelector((state) => state.tenant.tenant);

  const { data: products = [], isLoading: productsLoading } = useGetStorefrontProductsQuery(
    { slug: slug! },
    { skip: !slug },
  );
  const { data: categories = [], isLoading: categoriesLoading } = useGetStorefrontCategoriesQuery(
    { slug: slug! },
    { skip: !slug },
  );

  const isLoading = productsLoading || categoriesLoading;
  const featuredProducts = products.filter((p: any) => p.is_active).slice(0, 6);
  const isClosed = tenant ? !tenant.is_open : false;

  return (
    <div className="pb-10">

      {/* ── Store header (Verde Fresco style, matches Menu.tsx) ── */}
      {isLoading ? (
        <StoreHeaderSkeleton />
      ) : (
        <div>
          {/* Cover image / gradient */}
          <div className="relative h-36 overflow-hidden">
            {tenant?.banner_url ? (
              <img
                src={tenant.banner_url}
                alt={tenant?.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background:
                    'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
                }}
              >
                {/* Subtle dot-pattern overlay */}
                <div
                  className="absolute inset-0 opacity-[0.12]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, white 1.5px, transparent 1.5px)',
                    backgroundSize: '28px 28px',
                  }}
                />
              </div>
            )}
            {/* Gradient fade at bottom */}
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white/40 to-transparent" />
          </div>

          {/* Store info card — overlapping cover */}
          <div className="mx-4 -mt-10 bg-white rounded-2xl p-4 shadow-md border border-gray-100/80 relative">
            {/* Floating logo */}
            <div
              className="absolute -top-6 left-4 w-14 h-14 rounded-xl border-[3px] border-white shadow-sm overflow-hidden flex items-center justify-center text-white font-bold text-2xl"
              style={{
                background: tenant?.logo_url
                  ? undefined
                  : 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
              }}
            >
              {tenant?.logo_url ? (
                <img src={tenant.logo_url} alt={tenant?.name} className="w-full h-full object-cover" />
              ) : (
                tenant?.name?.charAt(0) || 'M'
              )}
            </div>

            {/* Name — push right of logo */}
            <div className="pl-[4.5rem]">
              <h1
                className="text-lg font-extrabold text-gray-900 leading-tight"
                style={{ letterSpacing: '-0.02em' }}
              >
                {tenant?.name || 'Restaurante'}
              </h1>
            </div>

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 text-xs text-gray-500">
              {/* Open / closed pill */}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px]',
                  tenant?.is_open
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-600',
                )}
              >
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    tenant?.is_open ? 'bg-green-500 animate-pulse' : 'bg-red-500',
                  )}
                />
                {tenant?.is_open
                  ? 'Aberto agora'
                  : tenant?.next_open_label
                    ? `Abre ${tenant.next_open_label}`
                    : 'Fechado'}
              </span>

              {tenant?.estimated_delivery_time && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-200" />
                  <span className="flex items-center gap-1">
                    <Timer className="w-3 h-3" />
                    {tenant.estimated_delivery_time}
                  </span>
                </>
              )}

              {tenant?.delivery_fee !== undefined && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-200" />
                  <span className="flex items-center gap-1">
                    <Bike className="w-3 h-3" />
                    {tenant.delivery_fee === 0
                      ? 'Entrega grátis'
                      : `Entrega ${formatPrice(tenant.delivery_fee)}`}
                  </span>
                </>
              )}

              {tenant?.min_order_value !== undefined && tenant.min_order_value > 0 && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-200" />
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Mín. {formatPrice(tenant.min_order_value)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Closed banner ── */}
      {!isLoading && isClosed && (
        <div className="mx-4 mt-4 flex items-center gap-3 bg-gray-900 text-white rounded-2xl px-4 py-3">
          <Lock className="w-4 h-4 shrink-0 text-gray-400" />
          <div>
            <p className="text-sm font-bold">Loja fechada no momento</p>
            {tenant?.next_open_label && (
              <p className="text-xs text-gray-400 mt-0.5">Abre {tenant.next_open_label}</p>
            )}
          </div>
        </div>
      )}

      {/* ── Categories ── */}
      <section className="px-4 pt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-gray-900" style={{ letterSpacing: '-0.02em' }}>
            Categorias
          </h3>
          {categories.length > 0 && (
            <Link
              to={`/${slug}/menu`}
              className="text-sm font-semibold flex items-center gap-1 transition-opacity hover:opacity-70"
              style={{ color: 'var(--tenant-primary)' }}
            >
              Ver todas
              <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {isLoading ? (
          <CategorySkeleton />
        ) : categories.length === 0 ? null : (
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
            {categories.map((category: any) => {
              const CatWrapper = isClosed ? 'div' : Link;
              const catProps = isClosed
                ? {}
                : { to: `/${slug}/menu?category=${category.id}` };

              return (
                <CatWrapper
                  key={category.id}
                  {...(catProps as any)}
                  className={cn(
                    'flex-shrink-0 group flex flex-col items-center',
                    isClosed ? 'cursor-not-allowed' : '',
                  )}
                >
                  <div
                    className={cn(
                      'w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 mb-2 ring-2 ring-transparent relative transition-all',
                      isClosed
                        ? 'grayscale opacity-50'
                        : 'group-hover:ring-[var(--tenant-primary)] group-hover:shadow-md',
                    )}
                  >
                    {isClosed && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-200/40">
                        <Lock className="w-3.5 h-3.5 text-gray-400" />
                      </div>
                    )}
                    {category.image_url ? (
                      <img
                        src={category.image_url}
                        alt={category.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-2xl font-bold text-white"
                        style={{
                          background: isClosed
                            ? 'linear-gradient(135deg, #9ca3af, #6b7280)'
                            : 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
                        }}
                      >
                        {category.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <p
                    className={cn(
                      'text-xs font-semibold text-center truncate w-20',
                      isClosed ? 'text-gray-400' : 'text-gray-700',
                    )}
                  >
                    {category.name}
                  </p>
                </CatWrapper>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Featured products — Destaques ── */}
      <section className="px-4 pt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-gray-900" style={{ letterSpacing: '-0.02em' }}>
            Destaques
          </h3>
          {featuredProducts.length > 0 && (
            <Link
              to={`/${slug}/menu`}
              className="text-sm font-semibold flex items-center gap-1 transition-opacity hover:opacity-70"
              style={{ color: 'var(--tenant-primary)' }}
            >
              Ver cardápio
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : featuredProducts.length === 0 ? null : (
          <div className="grid grid-cols-2 gap-3">
            {featuredProducts.map((product: any) => {
              const Wrapper = isClosed ? 'div' : Link;
              const wrapperProps = isClosed ? {} : { to: `/${slug}/menu/${product.id}` };

              const hasVariations = product.variations && product.variations.length > 0;
              const displayPrice = hasVariations
                ? Math.min(...product.variations.map((v: any) => v.price))
                : product.base_price;

              return (
                <Wrapper
                  key={product.id}
                  {...(wrapperProps as any)}
                  className={cn(
                    'bg-white rounded-2xl border overflow-hidden shadow-sm group relative transition-all duration-200',
                    isClosed
                      ? 'border-gray-200 cursor-not-allowed'
                      : 'border-gray-100 hover:shadow-md hover:border-gray-200 active:scale-[0.98]',
                  )}
                >
                  {/* Closed overlay */}
                  {isClosed && (
                    <div className="absolute inset-0 z-10 bg-gray-100/60 backdrop-blur-[1px] flex items-center justify-center">
                      <div className="bg-white/90 rounded-full p-2 shadow-sm">
                        <Lock className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  )}

                  {/* Image */}
                  <div
                    className={cn(
                      'aspect-square bg-gray-100 overflow-hidden relative',
                      isClosed ? 'grayscale opacity-60' : '',
                    )}
                  >
                    {product.image_url || product.category?.image_url ? (
                      <img
                        src={product.image_url || product.category?.image_url}
                        alt={product.name}
                        className={cn(
                          'w-full h-full object-cover transition-transform duration-300',
                          !isClosed && 'group-hover:scale-105',
                        )}
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-white/80"
                        style={{
                          background: isClosed
                            ? 'linear-gradient(135deg, #9ca3af, #6b7280)'
                            : 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
                        }}
                      >
                        <span className="text-4xl font-bold">
                          {product.name.charAt(0)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className={cn('p-3', isClosed && 'opacity-50')}>
                    <h4
                      className="font-bold text-gray-900 text-sm truncate leading-snug"
                      style={{ letterSpacing: '-0.01em' }}
                    >
                      {product.name}
                    </h4>
                    {product.description && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    )}
                    <div className="mt-2">
                      {hasVariations && (
                        <span className="text-[10px] text-gray-400 font-medium block">A partir de</span>
                      )}
                      <p
                        className="font-extrabold text-sm leading-tight"
                        style={{ color: isClosed ? '#9ca3af' : 'var(--tenant-primary)' }}
                      >
                        {formatPrice(displayPrice)}
                      </p>
                    </div>
                  </div>
                </Wrapper>
              );
            })}
          </div>
        )}
      </section>

      {/* ── CTA to full menu ── */}
      {!isLoading && featuredProducts.length > 0 && (
        <div className="px-4 pt-6">
          <Link
            to={`/${slug}/menu`}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--tenant-primary)',
              color: '#fff',
              boxShadow:
                '0 4px 16px -4px color-mix(in srgb, var(--tenant-primary) 50%, transparent)',
            }}
          >
            <UtensilsCrossed className="w-4 h-4" />
            Ver cardápio completo
          </Link>
        </div>
      )}

      {/* ── Empty state (no products and no categories) ── */}
      {!isLoading && products.length === 0 && categories.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))' }}
          >
            <UtensilsCrossed className="w-10 h-10 text-white" />
          </div>
          <h3 className="text-lg font-extrabold text-gray-800 mb-2" style={{ letterSpacing: '-0.02em' }}>
            Em breve!
          </h3>
          <p className="text-gray-500 text-sm max-w-xs leading-relaxed">
            O cardápio está sendo preparado. Volte em breve para conferir as deliciosas opções!
          </p>
        </div>
      )}
    </div>
  );
}
