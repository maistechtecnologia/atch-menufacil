import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  User,
  UserPlus,
  UserX,
  Truck,
  Store,
  UtensilsCrossed,
  CreditCard,
  Banknote,
  QrCode,
  Check,
  X,
  Lock,
  Unlock,
  Receipt,
} from 'lucide-react';
import {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetCustomersQuery,
  useCreateAdminOrderMutation,
  useCreateCustomerMutation,
  useGetCashRegisterQuery,
  useOpenCashRegisterMutation,
  useCloseCashRegisterMutation,
  useGetTablesQuery,
  useGetTenantBySlugQuery,
} from '@/api/adminApi';
import { useAppSelector as useAppSelectorStore } from '@/store/hooks';
import { useNotify } from '@/hooks/useNotify';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchInput } from '@/components/ui/SearchInput';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';
import { generatePixPayload, generatePixQrCodeDataUrl } from '@/utils/pixQrCode';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

interface CartItem {
  productId: string;
  productName: string;
  productImage?: string;
  variationId?: string;
  variationName?: string;
  unitPrice: number;
  quantity: number;
  extras: { name: string; price: number }[];
  notes?: string;
}

interface PaymentSplit {
  method: 'pix' | 'credit_card' | 'debit_card' | 'cash';
  amount: number;
}

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

const PAYMENT_METHODS = [
  {
    value: 'pix' as const,
    label: 'PIX',
    icon: QrCode,
    activeClass: 'bg-teal-50 text-teal-700 border-teal-300 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-700',
  },
  {
    value: 'credit_card' as const,
    label: 'Crédito',
    icon: CreditCard,
    activeClass: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-700',
  },
  {
    value: 'debit_card' as const,
    label: 'Débito',
    icon: CreditCard,
    activeClass: 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-700',
  },
  {
    value: 'cash' as const,
    label: 'Dinheiro',
    icon: Banknote,
    activeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700',
  },
];

const ORDER_TYPES = [
  { value: 'delivery', label: 'Delivery', icon: Truck },
  { value: 'pickup', label: 'Retirada', icon: Store },
  { value: 'dine_in', label: 'Mesa', icon: UtensilsCrossed },
];

// ─────────────────────────────────────────────
// ProductModal — unchanged logic, elevated UI
// ─────────────────────────────────────────────

function ProductModal({
  product,
  onClose,
  onAdd,
}: {
  product: any;
  onClose: () => void;
  onAdd: (item: CartItem) => void;
}) {
  const hasVariations = product.variations && product.variations.length > 0;
  const minVariations = product.minVariations ?? 0;
  const maxVariations = product.maxVariations ?? 0;
  const isMultiSelect = maxVariations > 1;
  const isRequired = minVariations > 0;

  const [selectedVariations, setSelectedVariations] = useState<Map<string, number>>(() => {
    if (hasVariations && !isMultiSelect && isRequired) {
      return new Map([[product.variations[0].id, 1]]);
    }
    return new Map();
  });
  const [selectedExtras, setSelectedExtras] = useState<Map<string, { name: string; price: number }>>(new Map());
  const [qty, setQty] = useState(1);
  const [itemNotes, setItemNotes] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const totalSelectedParts = Array.from(selectedVariations.values()).reduce((a, b) => a + b, 0);

  const toggleVariation = (variationId: string) => {
    setSelectedVariations((prev) => {
      const next = new Map(prev);
      if (!isMultiSelect) {
        if (next.has(variationId) && !isRequired) { next.clear(); } else { next.clear(); next.set(variationId, 1); }
      } else {
        if (next.has(variationId)) { next.delete(variationId); } else if (maxVariations === 0 || totalSelectedParts < maxVariations) { next.set(variationId, 1); }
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
      if (current <= 1) { next.delete(variationId); } else { next.set(variationId, current - 1); }
      return next;
    });
  };

  const toggleExtra = (extra: any, group: any) => {
    setSelectedExtras((prev) => {
      const next = new Map(prev);
      if (next.has(extra.id)) { next.delete(extra.id); }
      else {
        const selectedInGroup = group.extras.filter((e: any) => next.has(e.id)).length;
        if (group.maxSelect && selectedInGroup >= group.maxSelect) return prev;
        next.set(extra.id, { name: extra.name, price: Number(extra.price) });
      }
      return next;
    });
  };

  const getBasePrice = () => {
    if (selectedVariations.size === 0) return Number(product.basePrice);
    if (isMultiSelect && totalSelectedParts > 0) {
      const basePrice = Number(product.basePrice);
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
    const selected = product.variations?.find((v: any) => selectedVariations.has(v.id));
    return selected ? Number(selected.price) : Number(product.basePrice);
  };

  const unitPrice = getBasePrice();
  const extrasTotal = Array.from(selectedExtras.values()).reduce((s, e) => s + e.price, 0);
  const totalPrice = (unitPrice + extrasTotal) * qty;
  const isSelectionIncomplete = hasVariations && isRequired && isMultiSelect && totalSelectedParts < minVariations;

  const validate = (): string[] => {
    const errs: string[] = [];
    if (hasVariations && isRequired) {
      if (!isMultiSelect && selectedVariations.size === 0) errs.push('Selecione uma opção');
      else if (isMultiSelect && totalSelectedParts < minVariations)
        errs.push(`Selecione pelo menos ${minVariations} ${minVariations === 1 ? 'parte' : 'partes'}`);
    }
    if (product.extraGroups) {
      for (const group of product.extraGroups) {
        if (group.isRequired) {
          const selectedInGroup = group.extras.filter((e: any) => selectedExtras.has(e.id)).length;
          if (selectedInGroup < (group.minSelect || 1))
            errs.push(`Selecione pelo menos ${group.minSelect || 1} item em "${group.name}"`);
        }
      }
    }
    return errs;
  };

  const handleAdd = () => {
    const validationErrors = validate();
    if (validationErrors.length > 0) { setErrors(validationErrors); return; }
    setErrors([]);
    const selected = product.variations?.filter((v: any) => selectedVariations.has(v.id)) || [];
    let variationName: string | undefined;
    if (isMultiSelect && totalSelectedParts > 0) {
      variationName = selected
        .map((v: any) => { const vQty = selectedVariations.get(v.id) || 1; return `${vQty}/${totalSelectedParts} ${v.name}`; })
        .join(' / ');
    } else {
      variationName = selected.map((v: any) => v.name).join(' / ') || undefined;
    }
    onAdd({
      productId: product.id,
      productName: product.name,
      productImage: product.imageUrl,
      variationId: selected[0]?.id,
      variationName,
      unitPrice,
      quantity: qty,
      extras: Array.from(selectedExtras.values()),
      notes: itemNotes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={product.name} className="md:max-w-md">
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">

        {/* Variations */}
        {hasVariations && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <p className="text-sm font-semibold text-foreground">
                {isMultiSelect ? 'Escolha suas opções' : 'Escolha uma opção'}
              </p>
              {isRequired && <span className="text-destructive text-xs font-bold">*</span>}
            </div>

            {isMultiSelect && (
              <div className="mb-2">
                <p className="text-xs text-muted-foreground">
                  {minVariations === maxVariations
                    ? `Escolha ${maxVariations} ${maxVariations === 1 ? 'sabor' : 'sabores'} — pode ser um só sabor ou sabores diferentes`
                    : minVariations > 0
                      ? `Escolha de ${minVariations} a ${maxVariations} sabores`
                      : `Escolha até ${maxVariations} sabores`}
                </p>
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-1.5 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, (totalSelectedParts / maxVariations) * 100)}%`,
                        backgroundColor: totalSelectedParts >= minVariations
                          ? 'hsl(var(--ring))'
                          : '#f59e0b',
                      }}
                    />
                  </div>
                  <span className={cn('text-xs font-bold tabular-nums', totalSelectedParts >= minVariations ? 'text-primary' : 'text-amber-600')}>
                    {totalSelectedParts}/{maxVariations}
                  </span>
                </div>
                {totalSelectedParts > 0 && totalSelectedParts < minVariations && (
                  <p className="text-[10px] text-amber-600 mt-0.5">
                    Falta{minVariations - totalSelectedParts === 1 ? '' : 'm'} {minVariations - totalSelectedParts}
                  </p>
                )}
                {totalSelectedParts === maxVariations && (
                  <p className="text-[10px] text-primary mt-0.5 font-medium">Seleção completa!</p>
                )}
              </div>
            )}

            <div className="space-y-1">
              {product.variations.map((v: any) => {
                const isSelected = selectedVariations.has(v.id);
                const varQty = selectedVariations.get(v.id) || 0;
                const canAdd = maxVariations === 0 || totalSelectedParts < maxVariations;
                if (isMultiSelect) {
                  return (
                    <div
                      key={v.id}
                      className={cn(
                        'flex items-center justify-between px-3 py-2 rounded-lg border transition-all duration-150',
                        isSelected ? 'border-primary bg-primary/5' : 'border-border',
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-foreground">{v.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">{formatPrice(v.price)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isSelected && (
                          <button
                            onClick={() => decrementVariation(v.id)}
                            className="w-6 h-6 rounded-md border border-border flex items-center justify-center hover:bg-muted transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        )}
                        <span className={cn('w-5 text-center text-xs font-bold tabular-nums', isSelected ? 'text-foreground' : 'text-muted-foreground')}>
                          {varQty}
                        </span>
                        <button
                          onClick={() => incrementVariation(v.id)}
                          disabled={!canAdd}
                          className={cn(
                            'w-6 h-6 rounded-md border flex items-center justify-center transition-colors',
                            canAdd ? 'border-primary text-primary hover:bg-primary/5' : 'border-border text-muted-foreground cursor-not-allowed',
                          )}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                }
                return (
                  <button
                    key={v.id}
                    onClick={() => toggleVariation(v.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-all duration-150',
                      isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div className={cn('w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors', isSelected ? 'border-primary bg-primary' : 'border-muted-foreground/40')}>
                        {isSelected && <Check className="w-2 h-2 text-primary-foreground" />}
                      </div>
                      <span className="text-sm font-medium text-foreground">{v.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-muted-foreground">{formatPrice(v.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Extra groups */}
        {product.extraGroups?.map((group: any) => {
          if (!group.extras?.length) return null;
          const selectedInGroup = group.extras.filter((e: any) => selectedExtras.has(e.id)).length;
          return (
            <div key={group.id}>
              <div className="flex items-center gap-2 mb-1">
                <p className="text-sm font-semibold text-foreground">{group.name}</p>
                {group.isRequired && <span className="text-destructive text-xs font-bold">*</span>}
              </div>
              <p className="text-xs text-muted-foreground mb-2">
                {group.isRequired ? `De ${group.minSelect || 1} a ${group.maxSelect}` : `Até ${group.maxSelect}`}
                {selectedInGroup > 0 && (
                  <span className="ml-1 font-semibold text-primary">({selectedInGroup}/{group.maxSelect})</span>
                )}
              </p>
              <div className="space-y-1">
                {group.extras.map((extra: any) => {
                  const isSelected = selectedExtras.has(extra.id);
                  const atMax = !isSelected && group.maxSelect && selectedInGroup >= group.maxSelect;
                  return (
                    <button
                      key={extra.id}
                      onClick={() => !atMax && toggleExtra(extra, group)}
                      disabled={!!atMax}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-all duration-150',
                        atMax ? 'border-border opacity-40 cursor-not-allowed' : isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn('w-3.5 h-3.5 rounded border-2 flex items-center justify-center transition-colors', isSelected ? 'border-primary bg-primary' : 'border-muted-foreground/40')}>
                          {isSelected && <Check className="w-2 h-2 text-primary-foreground" />}
                        </div>
                        <span className="text-sm font-medium text-foreground">{extra.name}</span>
                      </div>
                      <span className="text-sm font-semibold text-muted-foreground">+ {formatPrice(extra.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Quantity */}
        <div className="flex items-center justify-between py-1">
          <p className="text-sm font-semibold text-foreground">Quantidade</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:bg-muted transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-base font-bold w-6 text-center tabular-nums">{qty}</span>
            <button
              onClick={() => setQty(qty + 1)}
              className="w-8 h-8 rounded-lg border border-primary text-primary flex items-center justify-center hover:bg-primary/5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Notes */}
        <textarea
          value={itemNotes}
          onChange={(e) => setItemNotes(e.target.value)}
          placeholder="Observação do item…"
          rows={2}
          className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground resize-none focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 transition-colors placeholder:text-muted-foreground"
        />

        {/* Validation errors */}
        {errors.length > 0 && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-2.5 space-y-0.5">
            {errors.map((err, i) => (
              <p key={i} className="text-xs text-destructive font-medium">{err}</p>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 mt-3 border-t border-border">
        {isSelectionIncomplete && (
          <p className="text-center text-xs text-amber-600 font-medium mb-2">
            Selecione {minVariations - totalSelectedParts} {minVariations - totalSelectedParts === 1 ? 'sabor' : 'sabores'} para adicionar
          </p>
        )}
        <Button onClick={handleAdd} className="w-full" size="lg" disabled={isSelectionIncomplete}>
          {isSelectionIncomplete ? 'Complete a seleção' : `Adicionar · ${formatPrice(totalPrice)}`}
        </Button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Main POS component
// ─────────────────────────────────────────────

export default function POS() {
  const notify = useNotify();
  const navigate = useNavigate();

  // ── Data hooks ──
  const { data: products = [] } = useGetProductsQuery();
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const [createOrder, { isLoading: creating }] = useCreateAdminOrderMutation();
  const [createCustomer, { isLoading: creatingCustomer }] = useCreateCustomerMutation();
  const { data: cashRegister } = useGetCashRegisterQuery();
  const [openRegister, { isLoading: openingRegister }] = useOpenCashRegisterMutation();
  const [closeRegister, { isLoading: closingRegister }] = useCloseCashRegisterMutation();
  const { data: tables = [] } = useGetTablesQuery();
  const tenantSlug = useAppSelectorStore((s) => s.adminAuth.tenantSlug);
  const { data: tenant } = useGetTenantBySlugQuery(tenantSlug!, { skip: !tenantSlug });

  // ── Register modals ──
  const [showOpenRegister, setShowOpenRegister] = useState(false);
  const [showCloseRegister, setShowCloseRegister] = useState(false);
  const [closingSummary, setClosingSummary] = useState<any>(null);
  const [openingBalance, setOpeningBalance] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const isCashRegisterOpen = !!cashRegister;

  // ── Catalog state ──
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  // ── Cart & order state ──
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState('pickup');
  const [selectedTableId, setSelectedTableId] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplit[]>([{ method: 'cash', amount: 0 }]);
  const [changeFor, setChangeFor] = useState('');
  const [notes, setNotes] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [pixQrUrl, setPixQrUrl] = useState<string | null>(null);
  const [pixPayloadStr, setPixPayloadStr] = useState('');

  // ── Derived ──
  const filteredProducts = useMemo(() => {
    return products.filter((p: any) => {
      if (p.isActive === false) return false;
      if (selectedCategory && p.categoryId !== selectedCategory) return false;
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [products, search, selectedCategory]);

  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers.slice(0, 10);
    const q = customerSearch.toLowerCase();
    return customers
      .filter((c: any) => c.name?.toLowerCase().includes(q) || c.phone?.includes(q))
      .slice(0, 10);
  }, [customers, customerSearch]);

  const subtotal = cart.reduce((sum, item) => {
    const extrasTotal = item.extras.reduce((s, e) => s + e.price, 0);
    return sum + (item.unitPrice + extrasTotal) * item.quantity;
  }, 0);
  const total = subtotal;
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // ── PIX QR ──
  const isPix = paymentSplits.some((s) => s.method === 'pix');
  const pixKey = tenant?.paymentConfig?.pixKey;
  useEffect(() => {
    if (!isPix || !pixKey || total <= 0) {
      setPixQrUrl(null);
      setPixPayloadStr('');
      return;
    }
    const payload = generatePixPayload({
      pixKey,
      merchantName: tenant?.name || 'MenuFacil',
      merchantCity: 'Brasil',
      amount: total,
      txId: '***',
    });
    setPixPayloadStr(payload);
    generatePixQrCodeDataUrl({
      pixKey,
      merchantName: tenant?.name || 'MenuFacil',
      merchantCity: 'Brasil',
      amount: total,
    }).then(setPixQrUrl).catch(() => setPixQrUrl(null));
  }, [isPix, pixKey, total, tenant?.name]);

  // ── Print helper ──
  const printCashReceipt = (title: string, data: Record<string, string>) => {
    const win = window.open('', '_blank', 'width=400,height=500');
    if (!win) return;
    win.document.write('<html><head><title>' + title + '</title><style>body{font-family:monospace;font-size:12px;padding:10px;max-width:300px;margin:0 auto}table{width:100%;border-collapse:collapse}td{padding:3px 0}.right{text-align:right}.bold{font-weight:bold}.center{text-align:center}.line{border-top:1px dashed #000;margin:8px 0}</style></head><body>');
    win.document.write('<div class="center"><strong>' + title.toUpperCase() + '</strong></div>');
    win.document.write('<div class="center">' + new Date().toLocaleString('pt-BR') + '</div>');
    win.document.write('<div class="line"></div>');
    win.document.write('<table>');
    for (const [k, v] of Object.entries(data)) {
      win.document.write('<tr><td>' + k + '</td><td class="right">' + v + '</td></tr>');
    }
    win.document.write('</table>');
    win.document.write('</body></html>');
    win.document.close();
    win.print();
  };

  // ── Cart handlers ──
  const handleProductClick = (product: any) => {
    const hasOptions =
      product.variations?.length > 0 ||
      product.extraGroups?.some((g: any) => g.extras?.length > 0);
    if (!hasOptions) {
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === product.id && !item.variationId);
        if (existing)
          return prev.map((item) =>
            item === existing ? { ...item, quantity: item.quantity + 1 } : item,
          );
        return [
          ...prev,
          {
            productId: product.id,
            productName: product.name,
            productImage: product.imageUrl,
            unitPrice: Number(product.basePrice),
            quantity: 1,
            extras: [],
          },
        ];
      });
    } else {
      setSelectedProduct(product);
    }
  };

  const addToCart = (item: CartItem) => setCart((prev) => [...prev, item]);

  const updateQuantity = (index: number, delta: number) =>
    setCart((prev) =>
      prev
        .map((item, i) => (i === index ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item))
        .filter((item) => item.quantity > 0),
    );

  const removeFromCart = (index: number) =>
    setCart((prev) => prev.filter((_, i) => i !== index));

  const updatePaymentSplit = (index: number, field: string, value: any) =>
    setPaymentSplits((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));

  const addPaymentSplit = () =>
    setPaymentSplits((prev) => [...prev, { method: 'pix', amount: 0 }]);

  const removePaymentSplit = (index: number) => {
    if (paymentSplits.length > 1) setPaymentSplits((prev) => prev.filter((_, i) => i !== index));
  };

  // ── Submit ──
  const handleSubmit = async () => {
    if (cart.length === 0) return;
    if (!isCashRegisterOpen) { setShowOpenRegister(true); return; }

    const data: any = {
      items: cart.map((item) => ({
        productId: item.productId,
        variationId: item.variationId || undefined,
        quantity: item.quantity,
        notes: item.notes || undefined,
        extras: item.extras.length > 0 ? item.extras : undefined,
      })),
      orderType,
      isPaid: true,
      tableId: orderType === 'dine_in' && selectedTableId ? selectedTableId : undefined,
      notes: [notes, deliveryNotes].filter(Boolean).join(' | ') || undefined,
    };

    if (selectedCustomer) {
      data.customerId = selectedCustomer.id;
      data.customerName = selectedCustomer.name;
    }

    if (paymentSplits.length === 1) {
      data.paymentMethod = paymentSplits[0].method;
      if (paymentSplits[0].method === 'cash' && changeFor) data.changeFor = parseFloat(changeFor);
    } else {
      data.paymentSplits = paymentSplits.map((s) => ({
        method: s.method,
        amount: s.amount || total / paymentSplits.length,
      }));
      data.paymentMethod = paymentSplits[0].method;
    }

    try {
      const order = await createOrder(data).unwrap();
      setOrderSuccess(order.orderNumber);
      setCart([]);
      setSelectedCustomer(null);
      setNotes('');
      setDeliveryNotes('');
      setChangeFor('');
      setSelectedTableId('');
      setPaymentSplits([{ method: 'cash', amount: 0 }]);
      setTimeout(() => setOrderSuccess(null), 4000);
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao criar pedido.');
    }
  };

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-background">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <Receipt className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-sm font-bold text-foreground tracking-tight">PDV</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-1.5">
            {isCashRegisterOpen ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                </span>
                <span className="text-xs font-medium text-primary">Caixa aberto</span>
                <span className="text-xs text-muted-foreground">· {formatPrice(cashRegister.openingBalance)}</span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-destructive/70" />
                <span className="text-xs font-medium text-destructive">Caixa fechado</span>
              </>
            )}
          </div>
        </div>

        <div>
          {isCashRegisterOpen ? (
            <button
              onClick={() => setShowCloseRegister(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 rounded-lg hover:bg-muted"
            >
              <Lock className="w-3.5 h-3.5" />
              Fechar caixa
            </button>
          ) : (
            <Button size="sm" onClick={() => setShowOpenRegister(true)}>
              <Unlock className="w-3.5 h-3.5" />
              Abrir caixa
            </Button>
          )}
        </div>
      </div>

      {/* ── Modals ── */}

      {/* Open Register */}
      {showOpenRegister && (
        <Modal open onClose={() => setShowOpenRegister(false)} title="Abrir caixa" className="md:max-w-sm">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Valor de abertura (R$)</label>
              <Input
                type="number"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && !openingRegister) {
                    try {
                      const bal = parseFloat(openingBalance) || 0;
                      await openRegister({ openingBalance: bal }).unwrap();
                      setShowOpenRegister(false);
                      setOpeningBalance('');
                      notify.success('Caixa aberto com sucesso!');
                      printCashReceipt('Abertura de Caixa', { 'Valor de abertura': 'R$ ' + bal.toFixed(2) });
                    } catch (err: any) {
                      notify.error(err?.data?.message || 'Erro ao abrir o caixa');
                    }
                  }
                }}
                placeholder="0,00"
                autoFocus
              />
            </div>
            <Button
              className="w-full"
              loading={openingRegister}
              onClick={async () => {
                try {
                  const bal = parseFloat(openingBalance) || 0;
                  await openRegister({ openingBalance: bal }).unwrap();
                  setShowOpenRegister(false);
                  setOpeningBalance('');
                  notify.success('Caixa aberto com sucesso!');
                  printCashReceipt('Abertura de Caixa', { 'Valor de abertura': 'R$ ' + bal.toFixed(2) });
                } catch (err: any) {
                  notify.error(err?.data?.message || 'Erro ao abrir o caixa');
                }
              }}
            >
              Abrir caixa
            </Button>
          </div>
        </Modal>
      )}

      {/* Close Register */}
      {showCloseRegister && (
        <Modal open onClose={() => setShowCloseRegister(false)} title="Fechar caixa" className="md:max-w-sm">
          <div className="space-y-4">
            {cashRegister && (
              <div className="bg-muted rounded-xl px-3 py-2.5 text-sm flex items-center justify-between">
                <span className="text-muted-foreground">Abertura</span>
                <span className="font-semibold text-foreground">{formatPrice(cashRegister.openingBalance)}</span>
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Valor em caixa (R$)</label>
              <Input
                type="number"
                value={closingBalance}
                onChange={(e) => setClosingBalance(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && !closingRegister) {
                    const result = await closeRegister({
                      closingBalance: parseFloat(closingBalance) || 0,
                      notes: closingNotes || undefined,
                    }).unwrap();
                    setShowCloseRegister(false);
                    setClosingBalance('');
                    setClosingNotes('');
                    setClosingSummary(result);
                  }
                }}
                placeholder="0,00"
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Observações</label>
              <textarea
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                placeholder="Observações do fechamento…"
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground resize-none focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 transition-colors placeholder:text-muted-foreground"
              />
            </div>
            <Button
              className="w-full"
              variant="danger"
              loading={closingRegister}
              onClick={async () => {
                const result = await closeRegister({
                  closingBalance: parseFloat(closingBalance) || 0,
                  notes: closingNotes || undefined,
                }).unwrap();
                setShowCloseRegister(false);
                setClosingBalance('');
                setClosingNotes('');
                setClosingSummary(result);
              }}
            >
              Fechar caixa
            </Button>
          </div>
        </Modal>
      )}

      {/* Closing Summary */}
      {closingSummary && (
        <Modal open onClose={() => setClosingSummary(null)} title="Resumo de fechamento" className="md:max-w-md">
          <div id="closing-summary-print" className="space-y-3">
            <div className="text-center pb-3 border-b border-border">
              <p className="text-sm font-semibold text-foreground">Fechamento de caixa</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {new Date(closingSummary.closedAt).toLocaleString('pt-BR')}
              </p>
            </div>

            {/* Summary rows */}
            <div className="space-y-2">
              {[
                { label: 'Abertura', value: formatPrice(closingSummary.openingBalance) },
                { label: 'Fechamento', value: formatPrice(closingSummary.closingBalance) },
                { label: 'Total de pedidos', value: String(closingSummary.ordersCount) },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium text-foreground">{value}</span>
                </div>
              ))}
            </div>

            <div className="h-px bg-border" />
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Vendas por método</p>

            <div className="space-y-1.5">
              {[
                { icon: Banknote, label: 'Dinheiro', value: closingSummary.totalCash, cls: 'text-emerald-600' },
                { icon: CreditCard, label: 'Crédito', value: closingSummary.totalCredit, cls: 'text-blue-600' },
                { icon: CreditCard, label: 'Débito', value: closingSummary.totalDebit, cls: 'text-indigo-600' },
                { icon: QrCode, label: 'PIX', value: closingSummary.totalPix, cls: 'text-teal-600' },
              ].map(({ icon: Icon, label, value, cls }) => (
                <div key={label} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Icon className={cn('w-3.5 h-3.5', cls)} />
                    {label}
                  </span>
                  <span className="font-medium text-foreground">{formatPrice(value)}</span>
                </div>
              ))}
            </div>

            <div className="h-px bg-border" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">Total geral</span>
              <span className="text-base font-extrabold text-primary tabular-nums">
                {formatPrice(
                  Number(closingSummary.totalCash) +
                  Number(closingSummary.totalCredit) +
                  Number(closingSummary.totalDebit) +
                  Number(closingSummary.totalPix),
                )}
              </span>
            </div>

            {closingSummary.closingNotes && (
              <div className="bg-muted rounded-lg px-3 py-2 mt-1">
                <p className="text-xs text-muted-foreground">{closingSummary.closingNotes}</p>
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-4 pt-3 border-t border-border">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                const win = window.open('', '_blank', 'width=400,height=600');
                if (!win) return;
                win.document.write(`<html><head><title>Fechamento de Caixa</title><style>body{font-family:monospace;font-size:12px;padding:10px;max-width:300px;margin:0 auto}table{width:100%;border-collapse:collapse}td{padding:3px 0}.right{text-align:right}.bold{font-weight:bold}.center{text-align:center}.line{border-top:1px dashed #000;margin:8px 0}</style></head><body>`);
                win.document.write('<div class="center"><strong>FECHAMENTO DE CAIXA</strong></div>');
                win.document.write('<div class="center">' + new Date(closingSummary.closedAt).toLocaleString('pt-BR') + '</div>');
                win.document.write('<div class="line"></div>');
                win.document.write('<table>');
                win.document.write('<tr><td>Abertura</td><td class="right">R$ ' + Number(closingSummary.openingBalance).toFixed(2) + '</td></tr>');
                win.document.write('<tr><td>Fechamento</td><td class="right">R$ ' + Number(closingSummary.closingBalance).toFixed(2) + '</td></tr>');
                win.document.write('<tr><td>Pedidos</td><td class="right">' + closingSummary.ordersCount + '</td></tr>');
                win.document.write('</table>');
                win.document.write('<div class="line"></div>');
                win.document.write('<div class="bold">VENDAS POR METODO</div>');
                win.document.write('<table>');
                win.document.write('<tr><td>Dinheiro</td><td class="right">R$ ' + Number(closingSummary.totalCash).toFixed(2) + '</td></tr>');
                win.document.write('<tr><td>Crédito</td><td class="right">R$ ' + Number(closingSummary.totalCredit).toFixed(2) + '</td></tr>');
                win.document.write('<tr><td>Débito</td><td class="right">R$ ' + Number(closingSummary.totalDebit).toFixed(2) + '</td></tr>');
                win.document.write('<tr><td>PIX</td><td class="right">R$ ' + Number(closingSummary.totalPix).toFixed(2) + '</td></tr>');
                win.document.write('</table>');
                win.document.write('<div class="line"></div>');
                const grandTotal =
                  Number(closingSummary.totalCash) +
                  Number(closingSummary.totalCredit) +
                  Number(closingSummary.totalDebit) +
                  Number(closingSummary.totalPix);
                win.document.write('<table><tr class="bold"><td>TOTAL GERAL</td><td class="right">R$ ' + grandTotal.toFixed(2) + '</td></tr></table>');
                if (closingSummary.closingNotes)
                  win.document.write('<div class="line"></div><div>Obs: ' + closingSummary.closingNotes + '</div>');
                win.document.write('</body></html>');
                win.document.close();
                win.print();
              }}
            >
              Imprimir
            </Button>
            <Button className="flex-1" onClick={() => setClosingSummary(null)}>Fechar</Button>
          </div>
        </Modal>
      )}

      {/* Product detail modal */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
        />
      )}

      {/* Order success toast */}
      {orderSuccess && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-primary text-primary-foreground px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-fade-in">
          <div className="w-6 h-6 rounded-full bg-primary-foreground/20 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-sm">Pedido #{orderSuccess} criado!</span>
          <button
            onClick={() => navigate('/admin/orders')}
            className="text-primary-foreground/70 hover:text-primary-foreground underline text-xs ml-1 transition-colors"
          >
            Ver
          </button>
        </div>
      )}

      {/* ── Closed register fullscreen gate ── */}
      {!isCashRegisterOpen ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 px-4">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Receipt className="w-10 h-10 text-primary" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-base font-semibold text-foreground">Caixa fechado</p>
            <p className="text-sm text-muted-foreground">Para efetuar vendas, abra o caixa primeiro.</p>
          </div>
          <Button size="lg" onClick={() => setShowOpenRegister(true)}>
            <Unlock className="w-4 h-4" />
            Abrir caixa
          </Button>
        </div>
      ) : (
        /* ── Two-pane POS ── */
        <div className="flex-1 flex overflow-hidden">

          {/* ─── LEFT: Catalog ─── */}
          <div className="flex-1 flex flex-col overflow-hidden min-w-0">

            {/* Search + category filter bar */}
            <div className="px-3 pt-3 pb-2 bg-card border-b border-border space-y-2 shrink-0">
              <SearchInput
                value={search}
                onChange={(val) => setSearch(val)}
                placeholder="Buscar produto…"
              />
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={cn(
                    'px-3 py-1 text-xs font-semibold rounded-full whitespace-nowrap transition-colors duration-150 shrink-0',
                    !selectedCategory
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground',
                  )}
                >
                  Todos
                </button>
                {categories
                  .filter((c: any) => c.isActive !== false)
                  .map((cat: any) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={cn(
                        'px-3 py-1 text-xs font-semibold rounded-full whitespace-nowrap transition-colors duration-150 shrink-0',
                        selectedCategory === cat.id
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>
            </div>

            {/* Product grid */}
            <div className="flex-1 overflow-y-auto p-3">
              {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {filteredProducts.map((product: any) => {
                    const hasOptions =
                      product.variations?.length > 0 ||
                      product.extraGroups?.some((g: any) => g.extras?.length > 0);
                    const inCart = cart
                      .filter((c) => c.productId === product.id)
                      .reduce((sum, c) => sum + c.quantity, 0);

                    return (
                      <button
                        key={product.id}
                        onClick={() => handleProductClick(product)}
                        className={cn(
                          'relative flex flex-col bg-card border rounded-xl text-left transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring overflow-hidden group',
                          inCart > 0
                            ? 'border-primary shadow-sm ring-1 ring-primary/20'
                            : 'border-border hover:border-primary/30 hover:shadow-sm',
                        )}
                      >
                        {/* In-cart badge */}
                        {inCart > 0 && (
                          <span className="absolute top-2 right-2 z-10 min-w-[1.25rem] h-5 px-1 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm tabular-nums">
                            {inCart}
                          </span>
                        )}

                        {/* Options badge */}
                        {hasOptions && !inCart && (
                          <span className="absolute top-2 right-2 z-10 bg-muted text-muted-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-md leading-none">
                            opções
                          </span>
                        )}

                        {/* Product image */}
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full aspect-square object-cover"
                          />
                        ) : (
                          <div className="w-full aspect-square bg-muted flex items-center justify-center">
                            <ShoppingBag className="w-8 h-8 text-muted-foreground/20" />
                          </div>
                        )}

                        {/* Product info */}
                        <div className="p-2.5 flex-1 flex flex-col">
                          <p className="text-xs font-semibold text-foreground leading-snug line-clamp-2 flex-1">
                            {product.name}
                          </p>
                          <p className="text-sm font-bold text-primary mt-1 tabular-nums">
                            {formatPrice(product.basePrice)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground py-16">
                  <ShoppingBag className="w-10 h-10 opacity-20" />
                  <p className="text-sm">Nenhum produto encontrado</p>
                  {(search || selectedCategory) && (
                    <button
                      onClick={() => { setSearch(''); setSelectedCategory(null); }}
                      className="text-xs text-primary hover:underline"
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ─── RIGHT: Order panel ─── */}
          <div className="w-[360px] shrink-0 flex flex-col bg-card border-l border-border overflow-hidden">

            {/* Scrollable top area */}
            <div className="flex-1 overflow-y-auto">

              {/* Order type */}
              <div className="p-3 border-b border-border">
                <div className="grid grid-cols-3 gap-1.5">
                  {ORDER_TYPES.map((type) => (
                    <button
                      key={type.value}
                      onClick={() => setOrderType(type.value)}
                      className={cn(
                        'flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150',
                        orderType === type.value
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <type.icon className="w-3.5 h-3.5 shrink-0" />
                      {type.label}
                    </button>
                  ))}
                </div>

                {orderType === 'delivery' && (
                  <textarea
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Endereço / referência…"
                    rows={2}
                    className="w-full mt-2 px-3 py-2 rounded-lg border border-border bg-background text-xs text-foreground resize-none focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 transition-colors placeholder:text-muted-foreground"
                  />
                )}

                {orderType === 'dine_in' && (
                  <select
                    value={selectedTableId}
                    onChange={(e) => setSelectedTableId(e.target.value)}
                    className="w-full mt-2 px-3 py-2 rounded-lg border border-border bg-background text-xs text-foreground focus:border-primary focus:outline-none appearance-none cursor-pointer"
                  >
                    <option value="">Selecionar mesa…</option>
                    {tables
                      .filter((t: any) => t.isActive)
                      .map((t: any) => (
                        <option key={t.id} value={t.id}>
                          Mesa {t.number}{t.label ? ` · ${t.label}` : ''}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {/* Customer picker */}
              <div className="px-3 py-2.5 border-b border-border">
                {selectedCustomer ? (
                  <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                        <User className="w-3 h-3 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{selectedCustomer.name}</p>
                        {selectedCustomer.phone && (
                          <p className="text-[10px] text-muted-foreground">{selectedCustomer.phone}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedCustomer(null)}
                      className="text-muted-foreground hover:text-foreground p-0.5 shrink-0 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : showCustomerSearch ? (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      <Input
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Nome ou telefone…"
                        className="text-xs h-8"
                        autoFocus
                      />
                      <button
                        onClick={() => { setShowCustomerSearch(false); setCustomerSearch(''); }}
                        className="text-muted-foreground hover:text-foreground p-1 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="max-h-32 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                      {filteredCustomers.map((c: any) => (
                        <button
                          key={c.id}
                          onClick={() => { setSelectedCustomer(c); setShowCustomerSearch(false); setCustomerSearch(''); }}
                          className="w-full px-3 py-2 text-left hover:bg-muted/60 transition-colors"
                        >
                          <p className="text-xs font-medium text-foreground">{c.name}</p>
                          <p className="text-[10px] text-muted-foreground">{c.phone}</p>
                        </button>
                      ))}
                      {filteredCustomers.length === 0 && (
                        <p className="text-[10px] text-muted-foreground text-center py-3">Nenhum encontrado</p>
                      )}
                    </div>
                  </div>
                ) : showNewCustomer ? (
                  <div className="space-y-1.5">
                    <Input
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                      placeholder="Nome"
                      className="text-xs h-8"
                      autoFocus
                    />
                    <Input
                      value={newCustomerPhone}
                      onChange={(e) => setNewCustomerPhone(e.target.value)}
                      placeholder="Telefone"
                      className="text-xs h-8"
                    />
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="flex-1 h-7 text-xs"
                        onClick={() => { setShowNewCustomer(false); setNewCustomerName(''); setNewCustomerPhone(''); }}
                      >
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 h-7 text-xs"
                        loading={creatingCustomer}
                        disabled={!newCustomerName.trim() || !newCustomerPhone.trim()}
                        onClick={async () => {
                          try {
                            const c = await createCustomer({
                              name: newCustomerName.trim(),
                              phone: newCustomerPhone.trim(),
                            }).unwrap();
                            setSelectedCustomer(c);
                            setShowNewCustomer(false);
                            setNewCustomerName('');
                            setNewCustomerPhone('');
                          } catch (err: any) {
                            notify.error(err?.data?.message || 'Erro ao cadastrar cliente.');
                          }
                        }}
                      >
                        Salvar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setShowCustomerSearch(true)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors duration-150"
                    >
                      <Search className="w-3 h-3" />
                      Buscar cliente
                    </button>
                    <button
                      onClick={() => setShowNewCustomer(true)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors duration-150"
                    >
                      <UserPlus className="w-3 h-3" />
                      Novo
                    </button>
                    <button
                      onClick={() => {}}
                      title="Sem cliente"
                      className="flex items-center justify-center py-2 px-2.5 rounded-lg border border-dashed border-border text-muted-foreground hover:border-border/80 hover:text-foreground transition-colors duration-150"
                    >
                      <UserX className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Cart items */}
              <div className="p-3">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
                      <ShoppingBag className="w-5 h-5 text-muted-foreground/40" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-foreground">Carrinho vazio</p>
                      <p className="text-[10px] text-muted-foreground">Clique em um produto para adicionar</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {cart.map((item, index) => {
                      const lineTotal = (item.unitPrice + item.extras.reduce((s, e) => s + e.price, 0)) * item.quantity;
                      return (
                        <div
                          key={`${item.productId}-${index}`}
                          className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-muted/40 group transition-colors duration-100"
                        >
                          {/* Info */}
                          <div className="flex-1 min-w-0 pt-0.5">
                            <p className="text-xs font-semibold text-foreground leading-tight">{item.productName}</p>
                            {item.variationName && (
                              <p className="text-[10px] text-muted-foreground mt-0.5">{item.variationName}</p>
                            )}
                            {item.extras.length > 0 && (
                              <p className="text-[10px] text-muted-foreground">
                                + {item.extras.map((e) => e.name).join(', ')}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-[10px] text-muted-foreground italic">{item.notes}</p>
                            )}
                          </div>

                          {/* Controls + price */}
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <p className="text-xs font-bold text-primary tabular-nums">{formatPrice(lineTotal)}</p>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => updateQuantity(index, -1)}
                                className="w-5 h-5 rounded border border-border flex items-center justify-center hover:bg-muted text-muted-foreground transition-colors"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span className="text-[10px] font-bold w-4 text-center tabular-nums">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(index, 1)}
                                className="w-5 h-5 rounded border border-primary/40 text-primary flex items-center justify-center hover:bg-primary/5 transition-colors"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => removeFromCart(index)}
                                className="w-5 h-5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-150 ml-0.5"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ─── Sticky payment + totals footer ─── */}
            {cart.length > 0 && (
              <div className="border-t border-border bg-card shrink-0">

                {/* Payment methods */}
                <div className="px-3 pt-3 pb-2 border-b border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Pagamento</p>
                    {paymentSplits.length < 4 && (
                      <button
                        onClick={addPaymentSplit}
                        className="flex items-center gap-0.5 text-[10px] text-primary hover:text-primary-dark font-semibold transition-colors"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        Dividir
                      </button>
                    )}
                  </div>

                  {paymentSplits.map((split, index) => (
                    <div key={index}>
                      <div className="flex gap-1">
                        {PAYMENT_METHODS.map((m) => (
                          <button
                            key={m.value}
                            onClick={() => updatePaymentSplit(index, 'method', m.value)}
                            className={cn(
                              'flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[10px] font-semibold transition-all duration-150',
                              split.method === m.value
                                ? m.activeClass
                                : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted',
                            )}
                          >
                            <m.icon className="w-3 h-3 shrink-0" />
                            {m.label}
                          </button>
                        ))}
                        {paymentSplits.length > 1 && (
                          <button
                            onClick={() => removePaymentSplit(index)}
                            className="text-muted-foreground hover:text-destructive px-1 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {paymentSplits.length > 1 && (
                        <Input
                          type="number"
                          value={split.amount || ''}
                          onChange={(e) => updatePaymentSplit(index, 'amount', parseFloat(e.target.value) || 0)}
                          placeholder="Valor"
                          className="text-xs h-7 mt-1"
                        />
                      )}
                    </div>
                  ))}

                  {/* Cash: change calculator */}
                  {paymentSplits.some((s) => s.method === 'cash') && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 rounded-lg p-2.5 space-y-1.5">
                      <div>
                        <label className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1 block">
                          Valor recebido (R$)
                        </label>
                        <Input
                          type="number"
                          value={changeFor}
                          onChange={(e) => setChangeFor(e.target.value)}
                          placeholder={total.toFixed(2)}
                          className="text-xs h-8 bg-white dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800"
                        />
                      </div>
                      {changeFor && parseFloat(changeFor) >= total && (
                        <div className="flex items-center justify-between px-0.5">
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">Troco</span>
                          <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                            {formatPrice(parseFloat(changeFor) - total)}
                          </span>
                        </div>
                      )}
                      {changeFor && parseFloat(changeFor) > 0 && parseFloat(changeFor) < total && (
                        <p className="text-[10px] text-destructive font-medium">
                          Valor insuficiente · faltam {formatPrice(total - parseFloat(changeFor))}
                        </p>
                      )}
                    </div>
                  )}

                  {/* PIX QR */}
                  {isPix && (
                    <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900 rounded-lg p-3 text-center">
                      {pixQrUrl ? (
                        <>
                          <p className="text-[10px] font-semibold text-teal-700 dark:text-teal-300 mb-2">
                            QR Code PIX · {formatPrice(total)}
                          </p>
                          <img src={pixQrUrl} alt="PIX QR Code" className="mx-auto w-36 h-36 rounded-lg" />
                          <button
                            onClick={() => navigator.clipboard.writeText(pixPayloadStr)}
                            className="mt-2 text-[10px] text-teal-600 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-200 font-semibold underline transition-colors"
                          >
                            Copiar código PIX
                          </button>
                        </>
                      ) : pixKey ? (
                        <p className="text-[10px] text-teal-700 dark:text-teal-400 font-medium">Gerando QR Code…</p>
                      ) : (
                        <p className="text-[10px] text-destructive font-medium">
                          Configure a chave PIX em Configurações › Pagamento
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Order notes */}
                <div className="px-3 py-2 border-b border-border">
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Observação do pedido…"
                    className="w-full text-xs text-foreground bg-transparent border-none outline-none placeholder:text-muted-foreground"
                  />
                </div>

                {/* Total + CTA */}
                <div className="px-3 py-3">
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {itemCount} {itemCount === 1 ? 'item' : 'itens'}
                    </span>
                    <span className="text-2xl font-extrabold text-foreground tabular-nums tracking-tight">
                      {formatPrice(total)}
                    </span>
                  </div>
                  <Button
                    onClick={handleSubmit}
                    loading={creating}
                    disabled={cart.length === 0}
                    className="w-full"
                    size="lg"
                  >
                    <Check className="w-4 h-4" />
                    Finalizar pedido
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
