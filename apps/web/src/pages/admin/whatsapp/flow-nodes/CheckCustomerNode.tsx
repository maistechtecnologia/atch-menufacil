import { Handle, Position, type NodeProps } from '@xyflow/react';
import { UserCheck } from 'lucide-react';
import { cn } from '@/utils/cn';

const CHECK_TYPE_LABELS: Record<string, string> = {
  isRegistered: 'Cadastrado?',
  hasRecentOrder: 'Pedido recente?',
  loyaltyPointsGt: 'Pontos fidelidade >',
};

export function CheckCustomerNode({ data, selected }: NodeProps) {
  const checkType = (data.checkType as string) || 'isRegistered';
  const label = CHECK_TYPE_LABELS[checkType] || checkType;

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-amber-200 bg-amber-50 shadow-sm overflow-hidden relative',
        selected && 'ring-2 ring-amber-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-amber-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-50">
        <UserCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide truncate">Verificar Cliente</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80">{label}</p>
      </div>
      <div className="flex justify-between px-3 pb-2 text-[10px] font-medium">
        <span className="text-emerald-600">Sim</span>
        <span className="text-red-500">Não</span>
      </div>
      <Handle
        type="source"
        id="true"
        position={Position.Bottom}
        style={{ left: '30%' }}
        className="!bg-green-500 !w-3 !h-3"
      />
      <Handle
        type="source"
        id="false"
        position={Position.Bottom}
        style={{ left: '70%' }}
        className="!bg-red-500 !w-3 !h-3"
      />
    </div>
  );
}
