import { Handle, Position, type NodeProps } from '@xyflow/react';
import { CreditCard } from 'lucide-react';
import { cn } from '@/utils/cn';

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  pixQrcode: 'PIX QR Code',
  pixCopyPaste: 'PIX Copia e Cola',
  paymentLink: 'Link de Pagamento',
  boleto: 'Boleto',
};

export function SendPaymentNode({ data, selected }: NodeProps) {
  const paymentType = (data.paymentType as string) || '';
  const label = PAYMENT_TYPE_LABELS[paymentType] || 'Pagamento';
  const content = (data.content as string) || '';
  const preview = content.length > 50 ? content.slice(0, 50) + '...' : content;

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-emerald-200 bg-emerald-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-emerald-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-emerald-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50">
        <CreditCard className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide truncate">{label}</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80 truncate">{preview || 'Sem mensagem'}</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-emerald-500 !w-3 !h-3" />
    </div>
  );
}
