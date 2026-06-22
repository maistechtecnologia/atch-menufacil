import { Handle, Position, type NodeProps } from '@xyflow/react';
import { GitBranch } from 'lucide-react';
import { cn } from '@/utils/cn';

export function ConditionNode({ data, selected }: NodeProps) {
  const field = (data.field as string) || '';
  const operator = (data.operator as string) || '';
  const value = (data.value as string) || '';
  const summary = field ? `${field} ${operator} ${value}` : 'Configurar...';

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-amber-200 bg-amber-50 shadow-sm overflow-hidden relative',
        selected && 'ring-2 ring-amber-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-amber-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-50">
        <GitBranch className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide truncate">Condição</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80 truncate">{summary}</p>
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
