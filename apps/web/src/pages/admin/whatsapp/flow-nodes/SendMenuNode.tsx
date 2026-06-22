import { Handle, Position, type NodeProps } from '@xyflow/react';
import { List } from 'lucide-react';
import { cn } from '@/utils/cn';

export function SendMenuNode({ data, selected }: NodeProps) {
  const title = (data.title as string) || 'Menu';
  const options = (data.options as Array<{ title: string }>) || [];

  return (
    <div
      className={cn(
        'min-w-[200px] max-w-[240px] rounded-xl border border-emerald-200 bg-emerald-50 shadow-sm overflow-hidden',
        selected && 'ring-2 ring-emerald-400 ring-offset-1',
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-emerald-500 !w-3 !h-3" />
      <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50">
        <List className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide truncate">Menu Interativo</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-foreground/80 font-medium truncate">{title}</p>
        {options.length > 0 && (
          <p className="text-xs text-emerald-600 mt-0.5">{options.length} opção(ões)</p>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-emerald-500 !w-3 !h-3" />
    </div>
  );
}
