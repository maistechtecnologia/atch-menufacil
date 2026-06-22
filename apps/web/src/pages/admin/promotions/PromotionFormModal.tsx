import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import {
  useCreatePromotionMutation,
  useUpdatePromotionMutation,
  useGetProductsQuery,
  useGetCategoriesQuery,
} from '@/api/adminApi';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';

const PROMO_TYPES = [
  { value: 'combo', label: 'Combo' },
  { value: 'happyHour', label: 'Happy Hour' },
  { value: 'weekday', label: 'Dia da Semana' },
  { value: 'buyXGetY', label: 'Compre X Leve Y' },
  { value: 'discount', label: 'Desconto' },
];

const DAYS = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  promotion?: any;
}

export default function PromotionFormModal({ open, onClose, promotion }: Props) {
  const notify = useNotify();
  const [createPromotion, { isLoading: isCreating }] = useCreatePromotionMutation();
  const [updatePromotion, { isLoading: isUpdating }] = useUpdatePromotionMutation();
  const { data: products = [] } = useGetProductsQuery();
  const { data: categories = [] } = useGetCategoriesQuery();

  const isEditing = !!promotion;
  const isLoading = isCreating || isUpdating;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('discount');
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [buyQuantity, setBuyQuantity] = useState('');
  const [getQuantity, setGetQuantity] = useState('');
  const [minOrderValue, setMinOrderValue] = useState('');

  useEffect(() => {
    if (promotion) {
      setName(promotion.name || '');
      setDescription(promotion.description || '');
      setType(promotion.type || 'discount');
      setDiscountType(promotion.discountType || 'percent');
      setDiscountValue(String(promotion.discountValue || ''));
      setIsActive(promotion.isActive ?? true);
      setValidFrom(promotion.validFrom ? promotion.validFrom.slice(0, 16) : '');
      setValidTo(promotion.validTo ? promotion.validTo.slice(0, 16) : '');
      setSelectedProducts(promotion.rules?.products || []);
      setSelectedCategories(promotion.rules?.categories || []);
      setSelectedDays(promotion.schedule?.days || []);
      setStartTime(promotion.schedule?.startTime || '');
      setEndTime(promotion.schedule?.endTime || '');
      setBuyQuantity(String(promotion.rules?.buyQuantity || ''));
      setGetQuantity(String(promotion.rules?.getQuantity || ''));
      setMinOrderValue(String(promotion.rules?.minOrderValue || ''));
    } else {
      setName('');
      setDescription('');
      setType('discount');
      setDiscountType('percent');
      setDiscountValue('');
      setIsActive(true);
      setValidFrom('');
      setValidTo('');
      setSelectedProducts([]);
      setSelectedCategories([]);
      setSelectedDays([]);
      setStartTime('');
      setEndTime('');
      setBuyQuantity('');
      setGetQuantity('');
      setMinOrderValue('');
    }
  }, [promotion, open]);

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const toggleProduct = (id: string) => {
    setSelectedProducts((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data: any = {
      name,
      description: description || null,
      type,
      discountType: discountType,
      discountValue: Number(discountValue),
      isActive: isActive,
      validFrom: validFrom || null,
      validTo: validTo || null,
      rules: {
        products: selectedProducts.length > 0 ? selectedProducts : undefined,
        categories: selectedCategories.length > 0 ? selectedCategories : undefined,
        buyQuantity: buyQuantity ? Number(buyQuantity) : undefined,
        getQuantity: getQuantity ? Number(getQuantity) : undefined,
        minOrderValue: minOrderValue ? Number(minOrderValue) : undefined,
      },
      schedule: {
        days: selectedDays.length > 0 ? selectedDays : undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
      },
    };

    try {
      if (isEditing) {
        await updatePromotion({ id: promotion.id, data }).unwrap();
      } else {
        await createPromotion(data).unwrap();
      }
      notify.success(isEditing ? 'Promoção atualizada com sucesso!' : 'Promoção criada com sucesso!');
      onClose();
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao salvar promoção.');
    }
  };

  const needsProductSelection = ['combo', 'happyHour', 'buyXGetY', 'discount'].includes(type);
  const needsSchedule = ['happyHour', 'weekday'].includes(type);
  const needsBuyXGetY = type === 'buyXGetY';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Promoção' : 'Nova Promoção'}
      className="md:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5 mt-1">
        {/* Basic info */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Informações básicas
          </p>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Nome <span className="text-destructive">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Happy Hour Pizza"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Descrição
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição opcional da promoção"
            />
          </div>
        </div>

        {/* Type */}
        <div className="pt-4 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Tipo de promoção
          </p>
          <div className="flex flex-wrap gap-2">
            {PROMO_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors',
                  type === t.value
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card border-border text-muted-foreground hover:border-primary hover:text-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Discount */}
        <div className="pt-4 border-t border-border space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Desconto
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Tipo de desconto <span className="text-destructive">*</span>
              </label>
              <div className="flex gap-2">
                {(['percent', 'fixed'] as const).map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setDiscountType(dt)}
                    className={cn(
                      'flex-1 py-2 rounded-xl text-sm font-medium border transition-colors',
                      discountType === dt
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card border-border text-muted-foreground hover:border-primary',
                    )}
                  >
                    {dt === 'percent' ? 'Percentual (%)' : 'Fixo (R$)'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Valor <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'percent' ? '10' : '5.00'}
                required
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Valor mínimo do pedido
            </label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={minOrderValue}
              onChange={(e) => setMinOrderValue(e.target.value)}
              placeholder="0.00 (opcional)"
            />
          </div>
        </div>

        {/* Buy X Get Y */}
        {needsBuyXGetY && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Regra Compre X Leve Y
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Quantidade a comprar
                </label>
                <Input
                  type="number"
                  min="1"
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(e.target.value)}
                  placeholder="2"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Quantidade grátis
                </label>
                <Input
                  type="number"
                  min="1"
                  value={getQuantity}
                  onChange={(e) => setGetQuantity(e.target.value)}
                  placeholder="1"
                />
              </div>
            </div>
          </div>
        )}

        {/* Schedule */}
        {needsSchedule && (
          <div className="pt-4 border-t border-border space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Agenda
            </p>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Dias da semana</p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={cn(
                      'w-11 h-11 rounded-xl text-sm font-medium border transition-colors',
                      selectedDays.includes(d.value)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card border-border text-muted-foreground hover:border-primary',
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                  Horário início
                </label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                  Horário fim
                </label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Product / Category selection */}
        {needsProductSelection && (
          <div className="pt-4 border-t border-border space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Aplicar a (opcional)
            </p>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Produtos</p>
              <div className="max-h-40 overflow-y-auto border border-border rounded-xl p-2 space-y-0.5 bg-muted/20">
                {products.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-3">
                    Nenhum produto cadastrado
                  </p>
                ) : (
                  products.map((p: any) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedProducts.includes(p.id)}
                        onChange={() => toggleProduct(p.id)}
                        className="rounded border-border"
                      />
                      <span className="text-foreground">{p.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Categorias</p>
              <div className="max-h-32 overflow-y-auto border border-border rounded-xl p-2 space-y-0.5 bg-muted/20">
                {categories.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-3">
                    Nenhuma categoria cadastrada
                  </p>
                ) : (
                  categories.map((c: any) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(c.id)}
                        onChange={() => toggleCategory(c.id)}
                        className="rounded border-border"
                      />
                      <span className="text-foreground">{c.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Validity dates */}
        <div className="pt-4 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Validade
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Válido de
              </label>
              <Input
                type="datetime-local"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Válido até
              </label>
              <Input
                type="datetime-local"
                value={validTo}
                onChange={(e) => setValidTo(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Status toggle */}
        <div className="pt-4 border-t border-border flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Promoção ativa</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Promoções inativas não são aplicadas aos pedidos
            </p>
          </div>
          <Toggle checked={isActive} onChange={setIsActive} />
        </div>

        {/* Form actions */}
        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={isLoading}>
            {isEditing ? 'Salvar alterações' : 'Criar promoção'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
