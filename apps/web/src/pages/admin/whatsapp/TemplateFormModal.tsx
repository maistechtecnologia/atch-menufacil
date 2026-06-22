import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Toggle } from '@/components/ui/Toggle';
import { Button } from '@/components/ui/Button';
import {
  useCreateWhatsappTemplateMutation,
  useUpdateWhatsappTemplateMutation,
} from '@/api/adminApi';

const TEMPLATE_TYPES = [
  { value: 'welcome', label: 'Boas-vindas' },
  { value: 'orderConfirmed', label: 'Pedido Confirmado' },
  { value: 'orderPreparing', label: 'Em Preparo' },
  { value: 'orderReady', label: 'Pronto' },
  { value: 'orderOutForDelivery', label: 'Saiu para Entrega' },
  { value: 'orderDelivered', label: 'Entregue' },
  { value: 'orderCancelled', label: 'Cancelado' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'custom', label: 'Personalizado' },
];

const PLACEHOLDER_GROUPS = [
  {
    label: 'Cliente & Pedido',
    items: [
      { key: '{{customerName}}', desc: 'Nome do cliente' },
      { key: '{{orderNumber}}', desc: 'Número do pedido' },
      { key: '{{total}}', desc: 'Valor total' },
      { key: '{{subtotal}}', desc: 'Subtotal' },
      { key: '{{deliveryFee}}', desc: 'Taxa de entrega' },
      { key: '{{discount}}', desc: 'Desconto' },
      { key: '{{orderType}}', desc: 'Tipo (delivery/pickup)' },
      { key: '{{paymentMethod}}', desc: 'Forma de pagamento' },
      { key: '{{itemsList}}', desc: 'Lista de itens' },
      { key: '{{itemsCount}}', desc: 'Qtd de itens' },
      { key: '{{notes}}', desc: 'Observações' },
    ],
  },
  {
    label: 'Loja',
    items: [
      { key: '{{storeName}}', desc: 'Nome da loja' },
      { key: '{{storePhone}}', desc: 'Telefone' },
      { key: '{{storeAddress}}', desc: 'Endereço' },
      { key: '{{storeStatus}}', desc: 'Aberto/Fechado' },
      { key: '{{storeStatusMessage}}', desc: 'Msg de status com horário' },
      { key: '{{storeHoursToday}}', desc: 'Horario de hoje' },
      { key: '{{storeHours}}', desc: 'Todos os horários' },
      { key: '{{storefrontUrl}}', desc: 'Link do cardápio' },
    ],
  },
];

const schema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  type: z.string().min(1, 'Tipo obrigatório'),
  content: z.string().min(1, 'Conteúdo obrigatório'),
  isActive: z.boolean(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  template?: any;
}

export default function TemplateFormModal({ open, onClose, template }: Props) {
  const [create, { isLoading: creating }] = useCreateWhatsappTemplateMutation();
  const [update, { isLoading: updating }] = useUpdateWhatsappTemplateMutation();
  const isEditing = !!template;

  const { control, handleSubmit, reset, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', type: 'custom', content: '', isActive: true },
  });

  useEffect(() => {
    if (template) {
      reset({ name: template.name, type: template.type, content: template.content, isActive: template.isActive });
    } else {
      reset({ name: '', type: 'custom', content: '', isActive: true });
    }
  }, [template, reset]);

  const contentValue = watch('content');

  const onSubmit = async (data: FormData) => {
    if (isEditing) {
      await update({ id: template.id, data });
    } else {
      await create(data as any);
    }
    onClose();
  };

  const previewValues: Record<string, string> = {
    customerName: 'Joao',
    orderNumber: '42',
    total: '59.90',
    subtotal: '52.90',
    deliveryFee: '7.00',
    discount: '0.00',
    orderType: 'delivery',
    paymentMethod: 'PIX',
    itemsList: '• 2x Pizza Margherita (Grande)\n• 1x Coca-Cola 2L',
    itemsCount: '3',
    notes: 'Sem cebola',
    storeName: 'Pizzaria do Joao',
    storePhone: '(11) 99999-9999',
    storeAddress: 'Rua das Flores, 123',
    storeStatus: 'Aberto',
    storeStatusMessage: '🟢 Estamos *abertos* hoje ate as 22:00!',
    storeHoursToday: '09:00 - 22:00',
    storeHours: 'Seg-Sex: 09:00-22:00\nSab: 10:00-23:00\nDom: Fechado',
    storefrontUrl: 'menufacil.../restaurante',
    nextOpen: 'Abrimos amanha as 09:00.',
  };

  const previewText = contentValue?.replace(
    /\{\{(\w+)\}\}/g,
    (_, key: string) => previewValues[key] || `{{${key}}}`,
  );

  const insertPlaceholder = (key: string) => {
    const textarea = document.querySelector<HTMLTextAreaElement>('textarea[name="content"]');
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const val = textarea.value;
      const newVal = val.substring(0, start) + key + val.substring(end);
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      nativeInputValueSetter?.call(textarea, newVal);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.focus();
      textarea.setSelectionRange(start + key.length, start + key.length);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? 'Editar Template' : 'Novo Template'} className="md:max-w-2xl">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={control} name="name" label="Nome">
            {(field) => <Input {...field} placeholder="Nome do template" />}
          </FormField>
          <FormField control={control} name="type" label="Tipo">
            {(field) => (
              <Select {...field}>
                {TEMPLATE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            )}
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <FormField control={control} name="content" label="Conteudo">
              {(field) => <Textarea {...field} rows={6} placeholder="Digite a mensagem..." />}
            </FormField>
            <div className="space-y-1.5">
              {PLACEHOLDER_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="text-xs font-medium text-gray-500 mb-0.5">{group.label}:</p>
                  <div className="flex flex-wrap gap-1">
                    {group.items.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        title={p.desc}
                        className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                        onClick={() => insertPlaceholder(p.key)}
                      >
                        <code>{p.key}</code>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {contentValue && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-xl p-3 h-fit">
              <p className="text-xs text-green-700 dark:text-green-300 font-medium mb-1">Preview:</p>
              <p className="text-sm text-green-900 dark:text-green-100 whitespace-pre-line">{previewText}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
          <FormField control={control} name="isActive" label="Ativo">
            {(field) => <Toggle checked={field.value} onChange={field.onChange} />}
          </FormField>
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={creating || updating}>
              {isEditing ? 'Salvar' : 'Criar'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
