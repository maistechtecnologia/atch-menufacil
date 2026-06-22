import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Save,
  Plus,
  MapPin,
  Users,
  Circle,
  Square,
  X,
  LayoutGrid,
  Grid3x3,
  CheckCircle2,
  AlertCircle,
  Clock,
  Wrench,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FormPageSkeleton } from '@/components/ui/Skeleton';
import {
  useGetTablesQuery,
  useGetFloorPlansQuery,
  useCreateFloorPlanMutation,
  useUpdateFloorPlanMutation,
} from '@/api/adminApi';
import { useNotify } from '@/hooks/useNotify';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FloorPlanItem {
  tableId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: 'rectangle' | 'circle';
  rotation: number;
}

interface FloorPlan {
  id: string;
  name: string;
  layout: FloorPlanItem[];
  createdAt: string;
  updatedAt: string;
}

interface Table {
  id: string;
  number: number;
  label: string | null;
  capacity: number;
  status: 'available' | 'occupied' | 'reserved' | 'maintenance';
  isActive: boolean;
}

interface DragState {
  tableId: string;
  offsetX: number;
  offsetY: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_COLORS: Record<Table['status'], { bg: string; border: string; text: string; ring: string }> = {
  available: {
    bg: 'bg-emerald-500/12',
    border: 'border-emerald-500/50',
    text: 'text-emerald-700 dark:text-emerald-400',
    ring: 'ring-emerald-500/40',
  },
  occupied: {
    bg: 'bg-red-500/12',
    border: 'border-red-500/50',
    text: 'text-red-700 dark:text-red-400',
    ring: 'ring-red-500/40',
  },
  reserved: {
    bg: 'bg-amber-500/12',
    border: 'border-amber-500/50',
    text: 'text-amber-700 dark:text-amber-400',
    ring: 'ring-amber-500/40',
  },
  maintenance: {
    bg: 'bg-muted',
    border: 'border-border',
    text: 'text-muted-foreground',
    ring: 'ring-border',
  },
};

const STATUS_LABELS: Record<Table['status'], string> = {
  available: 'Disponível',
  occupied: 'Ocupada',
  reserved: 'Reservada',
  maintenance: 'Manutenção',
};

const STATUS_ICONS: Record<Table['status'], typeof CheckCircle2> = {
  available: CheckCircle2,
  occupied: AlertCircle,
  reserved: Clock,
  maintenance: Wrench,
};

const BADGE_VARIANT: Record<Table['status'], 'success' | 'danger' | 'warning' | 'default'> = {
  available: 'success',
  occupied: 'danger',
  reserved: 'warning',
  maintenance: 'default',
};

const DEFAULT_ITEM_SIZE = 80;

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** Dot-grid canvas background — pure CSS, no heavy DOM */
function CanvasGrid() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="dot-grid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" className="fill-border opacity-60" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dot-grid)" />
    </svg>
  );
}

/** Plan selector rendered as a styled dropdown row */
function PlanSelector({
  plans,
  selectedId,
  onChange,
  hasUnsaved,
  onNewPlan,
}: {
  plans: FloorPlan[];
  selectedId: string | null;
  onChange: (id: string) => void;
  hasUnsaved: boolean;
  onNewPlan: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 border-b border-border bg-card/60">
      {/* Plan tabs */}
      <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto scrollbar-none">
        {plans.map((plan) => (
          <button
            key={plan.id}
            onClick={() => onChange(plan.id)}
            className={cn(
              'flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150',
              selectedId === plan.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
            )}
          >
            {plan.name}
          </button>
        ))}
        <button
          onClick={onNewPlan}
          className="flex-shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-150"
          aria-label="Nova planta"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova
        </button>
      </div>

      {/* Unsaved indicator */}
      {hasUnsaved && (
        <div className="flex-shrink-0 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse motion-reduce:animate-none" />
          Não salvo
        </div>
      )}
    </div>
  );
}

/** A single table token on the canvas */
function TableToken({
  item,
  table,
  isSelected,
  isDragging,
  onMouseDown,
  onClick,
}: {
  item: FloorPlanItem;
  table: Table;
  isSelected: boolean;
  isDragging: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent) => void;
}) {
  const colors = STATUS_COLORS[table.status];

  return (
    <div
      className={cn(
        'absolute flex flex-col items-center justify-center border-2 select-none',
        'transition-[box-shadow,transform] duration-100 motion-reduce:transition-none',
        colors.bg,
        colors.border,
        item.shape === 'circle' ? 'rounded-full' : 'rounded-xl',
        isSelected && [
          'ring-[3px]',
          colors.ring,
          'ring-offset-2 ring-offset-background',
        ],
        isDragging
          ? 'cursor-grabbing shadow-xl scale-105 z-20'
          : 'cursor-grab z-10 hover:shadow-md hover:-translate-y-px',
      )}
      style={{
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.height,
      }}
      onMouseDown={onMouseDown}
      onClick={onClick}
      role="button"
      aria-label={`Mesa ${table.number} — ${STATUS_LABELS[table.status]}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick(e as any);
      }}
    >
      <span className={cn('text-base font-bold leading-none tabular-nums', colors.text)}>
        {table.number}
      </span>
      <span className="text-[10px] text-muted-foreground mt-0.5 leading-none">
        {table.capacity}p
      </span>
    </div>
  );
}

/** Right sidebar: selected table inspector */
function TableInspector({
  table,
  item,
  onClose,
  onToggleShape,
  onRemove,
}: {
  table: Table;
  item: FloorPlanItem;
  onClose: () => void;
  onToggleShape: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const StatusIcon = STATUS_ICONS[table.status];
  const colors = STATUS_COLORS[table.status];

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden animate-scale-in motion-reduce:animate-none">
      {/* Inspector header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'w-7 h-7 rounded-lg flex items-center justify-center border',
              colors.bg,
              colors.border,
            )}
          >
            <span className={cn('text-xs font-bold tabular-nums', colors.text)}>
              {table.number}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-none">
              Mesa {table.number}
            </p>
            {table.label && (
              <p className="text-xs text-muted-foreground mt-0.5">{table.label}</p>
            )}
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors duration-150"
          aria-label="Fechar inspetor"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Properties */}
      <div className="px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Status</span>
          <div className="flex items-center gap-1.5">
            <StatusIcon className={cn('w-3.5 h-3.5', colors.text)} />
            <Badge variant={BADGE_VARIANT[table.status]}>
              {STATUS_LABELS[table.status]}
            </Badge>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Capacidade</span>
          <span className="text-xs font-semibold text-foreground flex items-center gap-1">
            <Users className="w-3 h-3 text-muted-foreground" />
            {table.capacity} pessoas
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Formato</span>
          <span className="text-xs font-semibold text-foreground capitalize">
            {item.shape === 'rectangle' ? 'Retângulo' : 'Círculo'}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Posição</span>
          <span className="text-xs font-mono text-muted-foreground">
            {item.x}×{item.y}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 pb-4 flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={() => onToggleShape(table.id)}
        >
          {item.shape === 'rectangle' ? (
            <Circle className="w-3.5 h-3.5" />
          ) : (
            <Square className="w-3.5 h-3.5" />
          )}
          {item.shape === 'rectangle' ? 'Círculo' : 'Retângulo'}
        </Button>
        <Button
          variant="danger"
          size="sm"
          className="flex-1"
          onClick={() => onRemove(table.id)}
        >
          <X className="w-3.5 h-3.5" />
          Remover
        </Button>
      </div>

      {/* Occupied notice */}
      {table.status === 'occupied' && (
        <div className="mx-4 mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900">
          <p className="text-xs font-semibold text-red-700 dark:text-red-400">
            Mesa com sessão ativa
          </p>
          <p className="text-xs text-red-600/80 dark:text-red-400/70 mt-0.5">
            Verifique os pedidos no painel de pedidos.
          </p>
        </div>
      )}
    </div>
  );
}

/** Legend strip */
function StatusLegend() {
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3">
      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2.5">
        Legenda
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {(Object.entries(STATUS_LABELS) as [Table['status'], string][]).map(([status, label]) => {
          const StatusIcon = STATUS_ICONS[status];
          const colors = STATUS_COLORS[status];
          return (
            <div key={status} className="flex items-center gap-2">
              <div
                className={cn(
                  'w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0',
                  colors.bg,
                  colors.border,
                )}
              >
                <StatusIcon className={cn('w-3 h-3', colors.text)} />
              </div>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Unplaced tables palette panel */
function TablePalette({
  unplacedTables,
  activeTables,
  selectedPlanId,
  onAdd,
}: {
  unplacedTables: Table[];
  activeTables: Table[];
  selectedPlanId: string | null;
  onAdd: (id: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Grid3x3 className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">Mesas disponíveis</span>
        </div>
        <span className="text-xs font-bold tabular-nums text-muted-foreground bg-muted rounded-full w-6 h-6 flex items-center justify-center">
          {unplacedTables.length}
        </span>
      </div>

      {/* List */}
      {unplacedTables.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8 px-4 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-500/40" />
          <p className="text-xs text-muted-foreground">
            {activeTables.length === 0
              ? 'Nenhuma mesa cadastrada'
              : 'Todas as mesas estão posicionadas'}
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {unplacedTables.map((table) => {
            const colors = STATUS_COLORS[table.status];
            const StatusIcon = STATUS_ICONS[table.status];
            return (
              <div
                key={table.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors duration-100 group"
              >
                {/* Table token preview */}
                <div
                  className={cn(
                    'w-9 h-9 rounded-lg flex items-center justify-center border flex-shrink-0',
                    colors.bg,
                    colors.border,
                  )}
                >
                  <span className={cn('text-sm font-bold tabular-nums', colors.text)}>
                    {table.number}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground leading-none truncate">
                    Mesa {table.number}
                    {table.label ? (
                      <span className="text-muted-foreground font-normal"> · {table.label}</span>
                    ) : null}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Users className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{table.capacity}</span>
                    <StatusIcon className={cn('w-3 h-3 ml-0.5', colors.text)} />
                    <span className={cn('text-xs', colors.text)}>{STATUS_LABELS[table.status]}</span>
                  </div>
                </div>

                {/* Add button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onAdd(table.id)}
                  disabled={!selectedPlanId}
                  title="Adicionar ao mapa"
                  className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex-shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function FloorPlanEditor() {
  const notify = useNotify();

  // --- API hooks ---
  const { data: tables = [], isLoading: tablesLoading } = useGetTablesQuery();
  const { data: floorPlans = [], isLoading: plansLoading } = useGetFloorPlansQuery();
  const [createFloorPlan, { isLoading: creating }] = useCreateFloorPlanMutation();
  const [updateFloorPlan, { isLoading: saving }] = useUpdateFloorPlanMutation();

  // --- Local state ---
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [layoutItems, setLayoutItems] = useState<FloorPlanItem[]>([]);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [newPlanModalOpen, setNewPlanModalOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);

  // --- Derived data ---
  const selectedPlan = (floorPlans as FloorPlan[]).find((p) => p.id === selectedPlanId) ?? null;
  const placedTableIds = new Set(layoutItems.map((item) => item.tableId));
  const activeTables = (tables as Table[]).filter((t) => t.isActive);
  const unplacedTables = activeTables.filter((t) => !placedTableIds.has(t.id));

  const getTable = useCallback(
    (id: string): Table | undefined => (tables as Table[]).find((t) => t.id === id),
    [tables],
  );

  // --- Sync layout when plan changes ---
  useEffect(() => {
    if (selectedPlan) {
      setLayoutItems(selectedPlan.layout ?? []);
      setHasUnsavedChanges(false);
      setSelectedTableId(null);
    }
  }, [selectedPlan]);

  // Auto-select first plan when data loads
  useEffect(() => {
    if (!selectedPlanId && (floorPlans as FloorPlan[]).length > 0) {
      setSelectedPlanId((floorPlans as FloorPlan[])[0].id);
    }
  }, [floorPlans, selectedPlanId]);

  // --- Drag handlers ---
  const handleMouseDown = useCallback(
    (e: React.MouseEvent, tableId: string) => {
      e.preventDefault();
      e.stopPropagation();
      const canvas = canvasRef.current;
      if (!canvas) return;

      const item = layoutItems.find((i) => i.tableId === tableId);
      if (!item) return;

      const rect = canvas.getBoundingClientRect();
      setDragState({
        tableId,
        offsetX: e.clientX - rect.left - item.x,
        offsetY: e.clientY - rect.top - item.y,
      });
      setSelectedTableId(tableId);
    },
    [layoutItems],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragState || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const newX = Math.max(
        0,
        Math.min(e.clientX - rect.left - dragState.offsetX, rect.width - DEFAULT_ITEM_SIZE),
      );
      const newY = Math.max(
        0,
        Math.min(e.clientY - rect.top - dragState.offsetY, rect.height - DEFAULT_ITEM_SIZE),
      );

      setLayoutItems((prev) =>
        prev.map((item) =>
          item.tableId === dragState.tableId
            ? { ...item, x: Math.round(newX), y: Math.round(newY) }
            : item,
        ),
      );
      setHasUnsavedChanges(true);
    },
    [dragState],
  );

  const handleMouseUp = useCallback(() => {
    setDragState(null);
  }, []);

  // --- Actions ---
  const handleAddToCanvas = useCallback(
    (tableId: string) => {
      const newItem: FloorPlanItem = {
        tableId: tableId,
        x: 40 + (layoutItems.length % 5) * 100,
        y: 40 + Math.floor(layoutItems.length / 5) * 100,
        width: DEFAULT_ITEM_SIZE,
        height: DEFAULT_ITEM_SIZE,
        shape: 'rectangle',
        rotation: 0,
      };
      setLayoutItems((prev) => [...prev, newItem]);
      setHasUnsavedChanges(true);
    },
    [layoutItems.length],
  );

  const handleRemoveFromCanvas = useCallback(
    (tableId: string) => {
      setLayoutItems((prev) => prev.filter((item) => item.tableId !== tableId));
      if (selectedTableId === tableId) setSelectedTableId(null);
      setHasUnsavedChanges(true);
    },
    [selectedTableId],
  );

  const handleToggleShape = useCallback((tableId: string) => {
    setLayoutItems((prev) =>
      prev.map((item) =>
        item.tableId === tableId
          ? { ...item, shape: item.shape === 'rectangle' ? 'circle' : 'rectangle' }
          : item,
      ),
    );
    setHasUnsavedChanges(true);
  }, []);

  const handleSave = useCallback(async () => {
    if (!selectedPlanId) return;
    try {
      await updateFloorPlan({ id: selectedPlanId, data: { layout: layoutItems } }).unwrap();
      setHasUnsavedChanges(false);
      notify.success('Layout salvo com sucesso!');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao salvar layout.');
    }
  }, [selectedPlanId, layoutItems, updateFloorPlan, notify]);

  const handleCreatePlan = useCallback(async () => {
    if (!newPlanName.trim()) return;
    try {
      const result = await createFloorPlan({ name: newPlanName.trim(), layout: [] }).unwrap();
      setNewPlanModalOpen(false);
      setNewPlanName('');
      if (result && typeof result === 'object' && 'id' in result) {
        setSelectedPlanId((result as { id: string }).id);
      }
      notify.success('Planta criada com sucesso!');
    } catch (err: any) {
      notify.error(err?.data?.message || 'Erro ao criar planta.');
    }
  }, [newPlanName, createFloorPlan, notify]);

  const handleCanvasClick = useCallback(() => {
    if (!dragState) {
      setSelectedTableId(null);
    }
  }, [dragState]);

  // --- Loading ---
  if (tablesLoading || plansLoading) {
    return <FormPageSkeleton />;
  }

  // --- Selected table info ---
  const selectedTable = selectedTableId ? getTable(selectedTableId) : null;
  const selectedItem = selectedTableId
    ? layoutItems.find((i) => i.tableId === selectedTableId)
    : null;

  const plans = floorPlans as FloorPlan[];
  const hasPlans = plans.length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* ── Page Header ── */}
      <PageHeader
        title="Mapa do Salão"
        description="Posicione e organize as mesas do seu espaço"
        actions={
          <div className="flex items-center gap-2">
            {!hasPlans && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNewPlanModalOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Nova Planta
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleSave}
              loading={saving}
              disabled={!selectedPlanId || !hasUnsavedChanges}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        }
      />

      {/* ── Body ── */}
      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">

        {/* ── Left: Canvas column ── */}
        <div className="flex-1 flex flex-col min-h-0 rounded-2xl border border-border bg-card overflow-hidden">

          {/* Plan selector tab bar */}
          {hasPlans && (
            <PlanSelector
              plans={plans}
              selectedId={selectedPlanId}
              onChange={setSelectedPlanId}
              hasUnsaved={hasUnsavedChanges}
              onNewPlan={() => setNewPlanModalOpen(true)}
            />
          )}

          {/* Canvas or empty state */}
          {!selectedPlanId ? (
            /* No plans at all */
            <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <LayoutGrid className="w-7 h-7 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Nenhuma planta criada</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[28ch] text-wrap-balance">
                  Crie uma planta para começar a posicionar as mesas do seu salão.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setNewPlanModalOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Criar Planta
              </Button>
            </div>
          ) : (
            /* The drag canvas */
            <div
              ref={canvasRef}
              className={cn(
                'relative flex-1 overflow-hidden select-none',
                'bg-background',
                dragState && 'cursor-grabbing',
              )}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onClick={handleCanvasClick}
              role="application"
              aria-label="Canvas do mapa de salão"
            >
              {/* Dot grid */}
              <CanvasGrid />

              {/* Empty canvas hint */}
              {layoutItems.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
                  <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center opacity-60">
                    <MapPin className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Clique em <ChevronDown className="inline w-3.5 h-3.5 -mt-0.5" /> nas mesas do painel para adicioná-las
                  </p>
                </div>
              )}

              {/* Rendered table tokens */}
              {layoutItems.map((item) => {
                const table = getTable(item.tableId);
                if (!table) return null;

                return (
                  <TableToken
                    key={item.tableId}
                    item={item}
                    table={table}
                    isSelected={selectedTableId === item.tableId}
                    isDragging={dragState?.tableId === item.tableId}
                    onMouseDown={(e) => handleMouseDown(e, item.tableId)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTableId(item.tableId);
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* ── Right: Sidebar ── */}
        <div className="w-full lg:w-72 flex flex-col gap-3">

          {/* Selected table inspector */}
          {selectedTable && selectedItem && (
            <TableInspector
              table={selectedTable}
              item={selectedItem}
              onClose={() => setSelectedTableId(null)}
              onToggleShape={handleToggleShape}
              onRemove={handleRemoveFromCanvas}
            />
          )}

          {/* Table palette */}
          <TablePalette
            unplacedTables={unplacedTables}
            activeTables={activeTables}
            selectedPlanId={selectedPlanId}
            onAdd={handleAddToCanvas}
          />

          {/* Legend */}
          <StatusLegend />
        </div>
      </div>

      {/* ── New Floor Plan Modal ── */}
      <Modal
        open={newPlanModalOpen}
        onClose={() => {
          setNewPlanModalOpen(false);
          setNewPlanName('');
        }}
        title="Nova Planta"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Nome da planta
            </label>
            <input
              type="text"
              value={newPlanName}
              onChange={(e) => setNewPlanName(e.target.value)}
              placeholder="Ex: Salão Principal, Terraço, Área VIP…"
              className={cn(
                'w-full px-4 py-3 border border-input rounded-xl',
                'text-foreground bg-card text-sm',
                'focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent',
                'transition-all duration-150 placeholder:text-muted-foreground',
              )}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newPlanName.trim()) handleCreatePlan();
              }}
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setNewPlanModalOpen(false);
                setNewPlanName('');
              }}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreatePlan}
              loading={creating}
              disabled={!newPlanName.trim()}
            >
              Criar Planta
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
