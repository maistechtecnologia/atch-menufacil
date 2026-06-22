import { Handle, Position, type NodeProps } from '@xyflow/react';
import { MessageCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export function WaitInputNode({ data, selected }: NodeProps) {
  const timeout = (data.timeoutMinutes as number) || 5;

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-violet-200 bg-violet-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-violet-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-violet-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-violet-50">
        <MessageCircle className="w-3.5 h-3.5 text-violet-600 shrink-0" />
        <span className="text-[10px] font-semibold text-violet-700 uppercase tracking-wide truncate">Aguardar Resposta</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80">Timeout: {timeout} min</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-violet-500 !w-3 !h-3" />
    </div>
  );
}
