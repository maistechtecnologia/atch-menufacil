import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Zap } from 'lucide-react';
import { cn } from '@/utils/cn';

export function TriggerNode({ data, selected }: NodeProps) {
  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-blue-200 bg-blue-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-blue-400 ring-offset-1',
      )}
    >
      <div className="flex items-center gap-2 px-3 py-2 bg-blue-50">
        <Zap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span className="text-[10px] font-semibold text-blue-700 uppercase tracking-wide truncate">Gatilho</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80 truncate">{(data.label as string) || 'Trigger'}</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-blue-500 !w-3 !h-3" />
    </div>
  );
}
