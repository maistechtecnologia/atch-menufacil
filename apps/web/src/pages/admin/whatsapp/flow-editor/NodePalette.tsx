import type { DragEvent } from 'react';
import { Zap, MessageSquare, GitBranch, MessageCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

interface PaletteItem {
  type: string;
  label: string;
  defaultData: Record<string, unknown>;
}

interface PaletteCategory {
  title: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  items: PaletteItem[];
}

const CATEGORIES: PaletteCategory[] = [
  {
    title: 'Gatilhos',
    color: 'bg-blue-500',
    icon: Zap,
    iconColor: 'text-blue-500',
    items: [
      { type: 'trigger', label: 'Mensagem Recebida', defaultData: { label: 'Mensagem Recebida', triggerType: 'messageReceived', triggerConfig: {} } },
      { type: 'trigger', label: 'Status do Pedido', defaultData: { label: 'Status do Pedido', triggerType: 'orderStatusChanged', triggerConfig: {} } },
      { type: 'trigger', label: 'Agendado', defaultData: { label: 'Agendado', triggerType: 'scheduled', triggerConfig: {} } },
      { type: 'trigger', label: 'Novo Cliente', defaultData: { label: 'Novo Cliente', triggerType: 'newCustomer', triggerConfig: {} } },
    ],
  },
  {
    title: 'Ações',
    color: 'bg-green-500',
    icon: MessageSquare,
    iconColor: 'text-green-500',
    items: [
      { type: 'sendMessage', label: 'Enviar Mensagem', defaultData: { content: '' } },
      { type: 'sendMedia', label: 'Enviar Mídia', defaultData: { mediaUrl: '', caption: '' } },
      { type: 'sendMenuLink', label: 'Enviar Cardápio', defaultData: { label: 'Link do cardápio' } },
      { type: 'sendMenu', label: 'Enviar Menu Interativo', defaultData: { title: 'Menu', description: 'Selecione uma opção:', buttonText: 'Ver opções', options: [], timeoutMinutes: 5 } },
      { type: 'sendPayment', label: 'Enviar Pagamento', defaultData: { paymentType: 'pixQrcode', content: '', pixKey: '', paymentUrl: '' } },
      { type: 'delay', label: 'Delay', defaultData: { minutes: 1 } },
      { type: 'transferHuman', label: 'Transferir p/ Atendente', defaultData: {} },
    ],
  },
  {
    title: 'Logica',
    color: 'bg-amber-500',
    icon: GitBranch,
    iconColor: 'text-amber-500',
    items: [
      { type: 'condition', label: 'Condicao', defaultData: { field: '', operator: 'eq', value: '' } },
      { type: 'checkHours', label: 'Verificar Horario', defaultData: {} },
      { type: 'checkCustomer', label: 'Verificar Cliente', defaultData: { checkType: 'isRegistered' } },
      { type: 'checkPaymentMethod', label: 'Verificar Pagamento', defaultData: { paymentMethod: 'pix' } },
      { type: 'lookupOrder', label: 'Consultar Pedido', defaultData: { label: 'Consultar pedido' } },
    ],
  },
  {
    title: 'Input',
    color: 'bg-purple-500',
    icon: MessageCircle,
    iconColor: 'text-purple-500',
    items: [
      { type: 'waitInput', label: 'Aguardar Resposta', defaultData: { timeoutMinutes: 5 } },
    ],
  },
];

interface NodePaletteProps {
  className?: string;
}

export function NodePalette({ className }: NodePaletteProps) {
  const onDragStart = (event: DragEvent, item: PaletteItem) => {
    const payload = JSON.stringify({ type: item.type, data: item.defaultData });
    event.dataTransfer.setData('application/reactflow', payload);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className={cn('w-56 bg-card border-r border-border overflow-y-auto p-3 space-y-4 shadow-sm', className)}>
      <h3 className="text-sm font-semibold text-foreground">Componentes</h3>
      {CATEGORIES.map((cat) => {
        const Icon = cat.icon;
        return (
          <div key={cat.title}>
            <div className="flex items-center gap-2 mb-2">
              <div className={cn('w-2.5 h-2.5 rounded-full', cat.color)} />
              <span className="text-xs font-semibold text-foreground">{cat.title}</span>
            </div>
            <div className="space-y-1">
              {cat.items.map((item) => (
                <div
                  key={`${item.type}-${item.label}`}
                  draggable
                  onDragStart={(e) => onDragStart(e, item)}
                  className="px-3 py-2 text-xs text-foreground bg-muted/40 rounded-lg cursor-grab hover:bg-muted active:cursor-grabbing transition-colors flex items-center gap-2"
                >
                  <Icon className={cn('w-3 h-3 shrink-0', cat.iconColor)} />
                  {item.label}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
