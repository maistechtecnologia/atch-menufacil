import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Clock } from 'lucide-react';
import { cn } from '@/utils/cn';

export function DelayNode({ data, selected }: NodeProps) {
  const minutes = (data.minutes as number) || 0;

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-green-200 bg-green-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-green-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-green-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-green-50">
        <Clock className="w-3.5 h-3.5 text-green-600 shrink-0" />
        <span className="text-[10px] font-semibold text-green-700 uppercase tracking-wide truncate">Delay</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80">{minutes} minuto{minutes !== 1 ? 's' : ''}</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-green-500 !w-3 !h-3" />
    </div>
  );
}
