import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Search } from 'lucide-react';
import { cn } from '@/utils/cn';

export function LookupOrderNode({ data, selected }: NodeProps) {
  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-amber-200 bg-amber-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-amber-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-amber-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-50">
        <Search className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide truncate">Consultar Pedido</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80">{(typeof data.label === 'string' && data.label) ? data.label : 'Buscar último pedido'}</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-amber-500 !w-3 !h-3" />
    </div>
  );
}
