import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Lock,
  Flame,
  Heart,
  Tag,
  Percent,
  Clock,
  Gift,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  MapPin,
  Bike,
  Timer,
} from 'lucide-react';
import { useGetStorefrontProductsQuery, useGetStorefrontCategoriesQuery, useGetActivePromotionsQuery } from '@/api/customerApi';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { toggleFavorite, selectFavoriteIds } from '@/store/slices/favoritesSlice';
import { selectTotalItems, selectSubtotal, openDrawer } from '@/store/slices/cartSlice';
import { formatPrice } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { SmartSearch } from '@/components/ui/SmartSearch';

const DIETARY_FILTERS = [
  { key: 'vegetariano', label: 'Vegetariano', emoji: '🥬' },
  { key: 'vegano', label: 'Vegano', emoji: '🌱' },
  { key: 'sem_gluten', label: 'Sem Gluten', emoji: '🚫' },
  { key: 'sem_lactose', label: 'Sem Lactose', emoji: '🥛' },
] as const;

// Skeleton row for loading state
function SkeletonRow() {
  return (
    <div className="flex gap-3 p-4 bg-white rounded-2xl border border-gray-100">
      <div className="w-20 h-20 rounded-xl skeleton-shimmer shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-3.5 rounded-full skeleton-shimmer w-2/3" />
        <div className="h-3 rounded-full skeleton-shimmer w-full" />
        <div className="h-3 rounded-full skeleton-shimmer w-4/5" />
        <div className="h-4 rounded-full skeleton-shimmer w-1/3 mt-3" />
      </div>
    </div>
  );
}

function StoreHeaderSkeleton() {
  return (
    <div>
      <div className="h-32 skeleton-shimmer" />
      <div className="mx-4 -mt-8 bg-white rounded-2xl p-4 shadow-sm border border-gray-100/80">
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

export default function Menu() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const tenant = useAppSelector((state) => state.tenant.tenant);
  const isClosed = tenant ? !tenant.is_open : false;
  const totalCartItems = useAppSelector(selectTotalItems);
  const cartSubtotal = useAppSelector(selectSubtotal);

  const { data: categories = [], isLoading: categoriesLoading } = useGetStorefrontCategoriesQuery(
    { slug: slug! },
    { skip: !slug },
  );
  const { data: products = [], isLoading: productsLoading } = useGetStorefrontProductsQuery(
    { slug: slug! },
    { skip: !slug },
  );

  const { data: activePromotions = [] } = useGetActivePromotionsQuery(
    { slug: slug! },
    { skip: !slug },
  );

  const navigate = useNavigate();
  const isLoading = categoriesLoading || productsLoading;

  const [activeCategory, setActiveCategory] = useState<string | null>(
    searchParams.get('category'),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDietaryFilters, setActiveDietaryFilters] = useState<string[]>([]);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const categorySectionRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const promoScrollRef = useRef<HTMLDivElement>(null);
  const [promoIndex, setPromoIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  // Trigger fade-in animation on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Compute top 5 products by order_count for "Mais Pedido" badge
  const topProductIds = useMemo(() => {
    const sorted = [...products]
      .filter((p: any) => (p.order_count ?? 0) > 0)
      .sort((a: any, b: any) => (b.order_count ?? 0) - (a.order_count ?? 0))
      .slice(0, 5)
      .map((p: any) => p.id);
    return new Set(sorted);
  }, [products]);

  // Items for SmartSearch
  const searchItems = useMemo(
    () =>
      products
        .filter((p: any) => p.is_active)
        .map((p: any) => ({
          id: p.id,
          label: p.name,
          description: p.description || undefined,
          image: p.image_url || p.category?.image_url || undefined,
        })),
    [products],
  );

  // Popular items: first 5 active products
  const popularItems = useMemo(() => searchItems.slice(0, 5), [searchItems]);

  const handleSmartSelect = useCallback(
    (item: { id: string; label: string }) => {
      navigate(`/${slug}/menu/${item.id}`);
    },
    [navigate, slug],
  );

  const handleSmartSearch = useCallback((q: string) => {
    setSearchQuery(q);
  }, []);

  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat) {
      setActiveCategory(cat);
    }
  }, [searchParams]);

  const handleCategoryClick = (categoryId: string | null) => {
    setActiveCategory(categoryId);
    if (categoryId) {
      setSearchParams({ category: categoryId });
      const section = categorySectionRefs.current.get(categoryId);
      if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      setSearchParams({});
    }

    if (categoryScrollRef.current) {
      const activeButton = categoryScrollRef.current.querySelector('[data-active="true"]');
      if (activeButton) {
        activeButton.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  };

  const handleToggleDietaryFilter = (key: string) => {
    setActiveDietaryFilters((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key],
    );
  };

  const filteredProducts = products.filter((product: any) => {
    if (!product.is_active) return false;

    const matchesCategory = activeCategory
      ? product.category_id === activeCategory
      : true;

    const matchesSearch = searchQuery
      ? product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchQuery.toLowerCase())
      : true;

    const matchesDietary =
      activeDietaryFilters.length === 0
        ? true
        : activeDietaryFilters.every((tag) =>
            (product.dietary_tags ?? []).includes(tag),
          );

    return matchesCategory && matchesSearch && matchesDietary;
  });

  // Build a map of productId -> promotion labels for badges on products
  const productPromoBadges = useMemo(() => {
    const badges: Record<string, string> = {};
    for (const promo of activePromotions) {
      const productIds = promo.rules?.products || [];
      const categoryIds = promo.rules?.categories || [];
      const label =
        promo.type === 'happy_hour'
          ? `Happy Hour -${promo.discount_type === 'percent' ? `${promo.discount_value}%` : `R$${Number(promo.discount_value).toFixed(2)}`}`
          : promo.type === 'combo'
            ? `Combo: ${promo.name}`
            : promo.type === 'buy_x_get_y'
              ? `Compre ${promo.rules?.buy_quantity || ''} Leve ${(promo.rules?.buy_quantity || 0) + (promo.rules?.get_quantity || 0)}`
              : `-${promo.discount_type === 'percent' ? `${promo.discount_value}%` : `R$${Number(promo.discount_value).toFixed(2)}`}`;

      for (const pid of productIds) {
        badges[pid] = label;
      }
      for (const cid of categoryIds) {
        for (const p of products) {
          if ((p as any).category_id === cid && !badges[(p as any).id]) {
            badges[(p as any).id] = label;
          }
        }
      }
    }
    return badges;
  }, [activePromotions, products]);

  // Group products by category for display when no category filter is active
  const groupedProducts = !activeCategory
    ? categories
        .map((cat: any) => ({
          ...cat,
          items: filteredProducts.filter((p: any) => p.category_id === cat.id),
        }))
        .filter((group: any) => group.items.length > 0)
    : null;

  // Count products per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      if ((p as any).is_active) {
        const catId = (p as any).category_id;
        counts[catId] = (counts[catId] || 0) + 1;
      }
    }
    return counts;
  }, [products]);

  // Auto-scroll promotions
  useEffect(() => {
    if (activePromotions.length <= 1) return;
    const interval = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % activePromotions.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [activePromotions.length]);

  // Scroll promo carousel to current index
  useEffect(() => {
    if (promoScrollRef.current) {
      const container = promoScrollRef.current;
      const child = container.children[promoIndex] as HTMLElement;
      if (child) {
        container.scrollTo({ left: child.offsetLeft - 16, behavior: 'smooth' });
      }
    }
  }, [promoIndex]);

  const scrollPromo = (direction: 'left' | 'right') => {
    setPromoIndex((prev) => {
      if (direction === 'left') return prev > 0 ? prev - 1 : activePromotions.length - 1;
      return prev < activePromotions.length - 1 ? prev + 1 : 0;
    });
  };

  return (
    <div className="pb-28 scroll-smooth">

      {/* ── Store header ── */}
      {isLoading ? (
        <StoreHeaderSkeleton />
      ) : (
        <div>
          {/* Cover image */}
          <div className="relative h-36 overflow-hidden">
            {tenant?.banner_url ? (
              <img
                src={tenant.banner_url}
                alt={tenant.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background: 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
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

          {/* Store info card — overlapping the cover */}
          <div className="mx-4 -mt-10 bg-white rounded-2xl p-4 shadow-md border border-gray-100/80 relative">
            {/* Logo */}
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

            {/* Name + meta row — push right of logo */}
            <div className="pl-[4.5rem]">
              <h1 className="text-lg font-extrabold text-gray-900 leading-tight" style={{ letterSpacing: '-0.02em' }}>
                {tenant?.name || 'Restaurante'}
              </h1>
            </div>

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 text-xs text-gray-500">
              {/* Open/closed pill */}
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
                    tenant?.is_open ? 'bg-green-500' : 'bg-red-500',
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
                    {tenant.delivery_fee === 0 ? 'Entrega grátis' : `Entrega ${formatPrice(tenant.delivery_fee)}`}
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

      {/* ── Sticky category nav ── */}
      <div className="sticky top-16 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100/80 mt-4">
        {/* Search bar */}
        <div className="px-4 pt-3 pb-2">
          <SmartSearch
            items={searchItems}
            onSelect={handleSmartSelect}
            onSearch={handleSmartSearch}
            placeholder="Buscar no cardápio…"
            storageKey="menu-search-recent"
            popularItems={popularItems}
          />
        </div>

        {/* Category chips */}
        {categories.length > 0 && (
          <div
            ref={categoryScrollRef}
            className="px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-none scroll-smooth snap-x"
          >
            <button
              onClick={() => handleCategoryClick(null)}
              data-active={!activeCategory}
              className={cn(
                'flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 snap-start flex items-center gap-1.5 border',
                !activeCategory
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-transparent border-gray-200 text-gray-600 hover:border-gray-300 active:scale-95',
              )}
              style={
                !activeCategory
                  ? { backgroundColor: 'var(--tenant-primary)' }
                  : {}
              }
            >
              Todos
              <span
                className={cn(
                  'text-[10px] font-bold px-1 py-0.5 rounded-full min-w-[18px] text-center',
                  !activeCategory ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-500',
                )}
              >
                {products.filter((p: any) => p.is_active).length}
              </span>
            </button>
            {categories.map((cat: any) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                data-active={activeCategory === cat.id}
                className={cn(
                  'flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 snap-start flex items-center gap-1.5 border',
                  activeCategory === cat.id
                    ? 'text-white border-transparent shadow-sm'
                    : 'bg-transparent border-gray-200 text-gray-600 hover:border-gray-300 active:scale-95',
                )}
                style={
                  activeCategory === cat.id
                    ? { backgroundColor: 'var(--tenant-primary)' }
                    : {}
                }
              >
                {cat.name}
                {categoryCounts[cat.id] > 0 && (
                  <span
                    className={cn(
                      'text-[10px] font-bold px-1 py-0.5 rounded-full min-w-[18px] text-center',
                      activeCategory === cat.id
                        ? 'bg-white/25 text-white'
                        : 'bg-gray-100 text-gray-500',
                    )}
                  >
                    {categoryCounts[cat.id]}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Dietary filter pills ── */}
      <div className="px-4 pt-3 flex gap-2 overflow-x-auto scrollbar-none">
        {DIETARY_FILTERS.map((filter) => (
          <button
            key={filter.key}
            onClick={() => handleToggleDietaryFilter(filter.key)}
            className={cn(
              'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 flex items-center gap-1.5 active:scale-95',
              activeDietaryFilters.includes(filter.key)
                ? 'text-white border-transparent shadow-sm'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300',
            )}
            style={
              activeDietaryFilters.includes(filter.key)
                ? { backgroundColor: 'var(--tenant-primary)' }
                : {}
            }
          >
            <span className="text-sm leading-none">{filter.emoji}</span>
            {filter.label}
          </button>
        ))}
      </div>

      {/* ── Closed banner ── */}
      {isClosed && tenant?.next_open_label && (
        <div className="mx-4 mt-4 flex items-center gap-3 bg-gray-900 text-white rounded-2xl px-4 py-3">
          <Lock className="w-4 h-4 shrink-0 text-gray-400" />
          <div>
            <p className="text-sm font-bold">Loja fechada no momento</p>
            <p className="text-xs text-gray-400 mt-0.5">Abre {tenant.next_open_label}</p>
          </div>
        </div>
      )}

      {/* ── Active Promotions ── */}
      {activePromotions.length > 0 && (
        <div className="px-4 pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Tag className="w-4 h-4" style={{ color: 'var(--tenant-primary)' }} />
              Promoções
            </h3>
            {activePromotions.length > 1 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => scrollPromo('left')}
                  className="p-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors active:scale-90"
                  aria-label="Promoção anterior"
                >
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={() => scrollPromo('right')}
                  className="p-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors active:scale-90"
                  aria-label="Próxima promoção"
                >
                  <ChevronRight className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={promoScrollRef}
            className="flex gap-3 overflow-x-auto scrollbar-none pb-1 scroll-smooth"
          >
            {activePromotions.map((promo: any, idx: number) => (
              <div
                key={promo.id}
                className={cn(
                  'flex-shrink-0 w-60 rounded-2xl transition-all duration-300',
                  idx === promoIndex ? 'scale-100 opacity-100' : 'scale-[0.97] opacity-75',
                )}
              >
                {/* Dark promo block per mock */}
                <div className="bg-gray-900 text-white rounded-2xl p-4 flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white/10 shrink-0">
                    {promo.type === 'happy_hour' && <Clock className="w-4 h-4 text-white" />}
                    {promo.type === 'combo' && <Gift className="w-4 h-4 text-white" />}
                    {promo.type === 'buy_x_get_y' && <Gift className="w-4 h-4 text-white" />}
                    {(promo.type === 'discount' || promo.type === 'weekday') && (
                      <Percent className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white leading-tight truncate">{promo.name}</p>
                    {promo.description && (
                      <p className="text-xs text-white/60 mt-0.5 line-clamp-1">{promo.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 bg-amber-400 text-amber-900 font-extrabold text-xs px-2.5 py-1.5 rounded-xl">
                    {promo.discount_type === 'percent'
                      ? `-${promo.discount_value}%`
                      : `-R$${Number(promo.discount_value).toFixed(2)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {activePromotions.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-3">
              {activePromotions.map((_: any, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setPromoIndex(idx)}
                  aria-label={`Ver promoção ${idx + 1}`}
                  className={cn(
                    'rounded-full transition-all duration-300',
                    idx === promoIndex ? 'w-5 h-1.5' : 'w-1.5 h-1.5 bg-gray-300 hover:bg-gray-400',
                  )}
                  style={idx === promoIndex ? { backgroundColor: 'var(--tenant-primary)' } : {}}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Product list ── */}
      <div className="px-4 pt-5">
        {isLoading ? (
          // Skeleton rows
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : activeCategory || searchQuery ? (
          // Flat image-led rows when filtered
          <div className="space-y-3">
            {filteredProducts.map((product: any, idx: number) => (
              <ProductRow
                key={product.id}
                product={product}
                slug={slug!}
                isClosed={isClosed}
                isTopProduct={topProductIds.has(product.id)}
                promoBadge={productPromoBadges[product.id]}
                index={idx}
                isVisible={isVisible}
              />
            ))}
          </div>
        ) : (
          // Grouped by category — image-led rows per group
          <div className="space-y-8">
            {groupedProducts?.map((group: any) => (
              <div
                key={group.id}
                ref={(el) => {
                  if (el) categorySectionRefs.current.set(group.id, el);
                }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <h2
                    className="text-base font-extrabold text-gray-900"
                    style={{ letterSpacing: '-0.02em' }}
                  >
                    {group.name}
                  </h2>
                  <div className="flex-1 h-px bg-gray-100" />
                  <span className="text-xs font-medium text-gray-400">
                    {group.items.length} {group.items.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                <div className="space-y-3">
                  {group.items.map((product: any, idx: number) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      slug={slug!}
                      isClosed={isClosed}
                      isTopProduct={topProductIds.has(product.id)}
                      promoBadge={productPromoBadges[product.id]}
                      index={idx}
                      isVisible={isVisible}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filteredProducts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-gray-200" />
            </div>
            <p className="text-base font-semibold text-gray-500">Nenhum produto encontrado</p>
            <p className="text-sm text-gray-400 mt-1 max-w-xs">
              Tente buscar por outro termo ou categoria
            </p>
          </div>
        )}
      </div>

      {/* ── Floating cart bar ── */}
      {totalCartItems > 0 && (
        <div className="sticky bottom-[72px] px-4 pb-2 pointer-events-none z-30">
          <button
            onClick={() => dispatch(openDrawer())}
            className={cn(
              'pointer-events-auto w-full flex items-center justify-between rounded-2xl px-4 py-3.5 text-white shadow-xl transition-all duration-300 active:scale-[0.98]',
              '@media (prefers-reduced-motion: reduce) { transition: none }',
            )}
            style={{
              background: 'var(--tenant-primary)',
              boxShadow: '0 8px 24px -6px color-mix(in srgb, var(--tenant-primary) 55%, transparent)',
            }}
            aria-label={`Ver sacola — ${totalCartItems} ${totalCartItems === 1 ? 'item' : 'itens'}`}
          >
            <div className="flex items-center gap-3">
              {/* Item count pill */}
              <span className="bg-white/25 w-7 h-7 rounded-lg flex items-center justify-center font-extrabold text-sm">
                {totalCartItems}
              </span>
              <div className="text-left">
                <span className="block text-sm font-bold leading-tight">Ver sacola</span>
                <span className="block text-xs opacity-80 leading-tight">
                  {totalCartItems} {totalCartItems === 1 ? 'item' : 'itens'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-extrabold text-sm">
              <ShoppingBag className="w-4 h-4 opacity-80" />
              {formatPrice(cartSubtotal)}
            </div>
          </button>
        </div>
      )}
    </div>
  );
}

// ── Image-led product row ────────────────────────────────────────────────────
function ProductRow({
  product,
  slug,
  isClosed,
  isTopProduct,
  promoBadge,
  index,
  isVisible,
}: {
  product: any;
  slug: string;
  isClosed: boolean;
  isTopProduct?: boolean;
  promoBadge?: string;
  index: number;
  isVisible: boolean;
}) {
  const dispatch = useAppDispatch();
  const favoriteIds = useAppSelector(selectFavoriteIds);
  const isFavorited = favoriteIds.includes(product.id);
  const [heartAnimating, setHeartAnimating] = useState(false);

  const hasVariations = product.variations && product.variations.length > 0;

  const minPrice = hasVariations
    ? Math.min(...product.variations.map((v: any) => v.price))
    : product.base_price;

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartAnimating(true);
    dispatch(toggleFavorite(product.id));
    setTimeout(() => setHeartAnimating(false), 400);
  };

  // Dietary tag dots
  const dietaryDots = useMemo(() => {
    const tags = product.dietary_tags ?? [];
    const dotMap: Record<string, string> = {
      vegetariano: '#22c55e',
      vegano: '#16a34a',
      sem_gluten: '#f59e0b',
      sem_lactose: '#3b82f6',
    };
    return tags
      .filter((t: string) => dotMap[t])
      .map((t: string) => ({ key: t, color: dotMap[t] }));
  }, [product.dietary_tags]);

  // Staggered entrance
  const animationDelay = `${Math.min(index * 50, 350)}ms`;

  const rowContent = (
    <>
      {/* Product image / fallback tile */}
      <div className="relative shrink-0">
        <div
          className={cn(
            'w-20 h-20 rounded-xl overflow-hidden flex items-center justify-center text-3xl',
            isClosed ? 'grayscale opacity-60' : '',
          )}
        >
          {product.image_url || product.category?.image_url ? (
            <img
              src={product.image_url || product.category?.image_url}
              alt={product.name}
              className={cn(
                'w-full h-full object-cover transition-transform duration-500',
                !isClosed && 'group-hover:scale-105',
              )}
              loading="lazy"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-white/80 text-2xl font-bold"
              style={{
                background: isClosed
                  ? 'linear-gradient(135deg, #d1d5db, #9ca3af)'
                  : 'linear-gradient(135deg, var(--tenant-primary), var(--tenant-primary-dark))',
              }}
            >
              {product.name.charAt(0)}
            </div>
          )}
        </div>

        {/* Closed overlay on image */}
        {isClosed && (
          <div className="absolute inset-0 rounded-xl bg-gray-100/50 flex items-center justify-center">
            <Lock className="w-3.5 h-3.5 text-gray-400" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className={cn('flex-1 min-w-0', isClosed && 'opacity-60')}>
        {/* Badges row */}
        {(isTopProduct || promoBadge) && (
          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
            {isTopProduct && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                <Flame className="w-3 h-3" />
                Mais pedido
              </span>
            )}
            {promoBadge && (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: 'var(--tenant-primary)' }}
              >
                <Tag className="w-3 h-3" />
                {promoBadge}
              </span>
            )}
          </div>
        )}

        <div className="flex items-start gap-1">
          <h3 className="text-sm font-bold text-gray-900 leading-snug flex-1 line-clamp-1" style={{ letterSpacing: '-0.01em' }}>
            {product.name}
          </h3>
          {/* Dietary dots */}
          {dietaryDots.length > 0 && (
            <div className="flex items-center gap-1 shrink-0 mt-0.5">
              {dietaryDots.map((dot: { key: string; color: string }) => (
                <span
                  key={dot.key}
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: dot.color }}
                  title={dot.key}
                />
              ))}
            </div>
          )}
        </div>

        {product.description && (
          <p className="text-xs text-gray-500 line-clamp-2 mt-0.5 leading-relaxed">
            {product.description}
          </p>
        )}

        {/* Price + add button */}
        <div className="flex items-center justify-between mt-2.5">
          <div>
            {hasVariations && (
              <span className="text-[10px] text-gray-400 font-medium block">A partir de</span>
            )}
            <p
              className="text-base font-extrabold leading-tight"
              style={{ color: isClosed ? '#9ca3af' : 'var(--tenant-primary)' }}
            >
              {formatPrice(minPrice)}
            </p>
          </div>

          {!isClosed && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = `/${slug}/menu/${product.id}`;
              }}
              className="p-2 rounded-xl text-white shadow-sm transition-all duration-200 hover:brightness-90 active:scale-90"
              style={{ backgroundColor: 'var(--tenant-primary)' }}
              aria-label={`Ver ${product.name}`}
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Favorite button — absolute top-right of the row */}
      <button
        onClick={handleFavoriteClick}
        className={cn(
          'absolute top-3 right-3 p-1.5 rounded-full bg-white shadow-sm border border-gray-100 transition-all duration-200 z-10',
          'hover:shadow-md active:scale-90',
          heartAnimating && 'scale-125',
        )}
        aria-label={isFavorited ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
      >
        <Heart
          className={cn(
            'w-3.5 h-3.5 transition-all duration-300',
            isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-400',
          )}
        />
      </button>
    </>
  );

  const baseClass = cn(
    'relative flex gap-3 p-4 bg-white rounded-2xl border overflow-hidden group transition-all duration-300',
    isClosed
      ? 'border-gray-200 cursor-not-allowed'
      : 'border-gray-100 hover:shadow-md hover:border-gray-200 active:scale-[0.99]',
    isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3',
  );

  if (isClosed) {
    return (
      <div className={baseClass} style={{ transitionDelay: animationDelay }}>
        {rowContent}
      </div>
    );
  }

  return (
    <Link
      to={`/${slug}/menu/${product.id}`}
      className={baseClass}
      style={{ transitionDelay: animationDelay }}
    >
      {rowContent}
    </Link>
  );
}
