import { Handle, Position, type NodeProps } from '@xyflow/react';
import { UserPlus } from 'lucide-react';
import { cn } from '@/utils/cn';

export function TransferHumanNode({ selected }: NodeProps) {
  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-slate-200 bg-slate-100 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-slate-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-slate-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-100">
        <UserPlus className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <span className="text-[10px] font-semibold text-slate-700 uppercase tracking-wide truncate">Transferir</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80">Transferir p/ Atendente</p>
      </div>
    </div>
  );
}
