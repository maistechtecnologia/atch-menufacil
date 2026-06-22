import { Handle, Position, type NodeProps } from '@xyflow/react';
import { CreditCard } from 'lucide-react';
import { cn } from '@/utils/cn';

const METHOD_LABELS: Record<string, string> = {
  pix: 'PIX',
  credit_card: 'Cartão Crédito',
  debit_card: 'Cartão Débito',
  cash: 'Dinheiro',
};

export function CheckPaymentMethodNode({ data, selected }: NodeProps) {
  const method = (data.paymentMethod as string) || 'pix';

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-amber-200 bg-amber-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-amber-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-amber-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-50">
        <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide truncate">Pgto = {METHOD_LABELS[method] || method}</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80 truncate">Verificar método de pagamento</p>
      </div>
      <div className="flex justify-between px-3 pb-2 text-[10px] font-medium">
        <span className="text-emerald-600">Sim</span>
        <span className="text-red-500">Não</span>
      </div>
      <Handle type="source" position={Position.Bottom} id="true" className="!bg-green-500 !w-3 !h-3" style={{ left: '30%' }} />
      <Handle type="source" position={Position.Bottom} id="false" className="!bg-red-400 !w-3 !h-3" style={{ left: '70%' }} />
    </div>
  );
}
