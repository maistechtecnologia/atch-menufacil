import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Copy, Workflow } from 'lucide-react';
import { useNotify } from '@/hooks/useNotify';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Toggle } from '@/components/ui/Toggle';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  useGetWhatsappFlowsQuery,
  useCreateWhatsappFlowMutation,
  useUpdateWhatsappFlowMutation,
  useDeleteWhatsappFlowMutation,
  useDuplicateWhatsappFlowMutation,
} from '@/api/adminApi';

const TRIGGER_LABELS: Record<string, string> = {
  messageReceived: 'Mensagem Recebida',
  orderStatusChanged: 'Status do Pedido',
  scheduled: 'Agendado',
  newCustomer: 'Novo Cliente',
};

const TRIGGER_VARIANTS: Record<string, 'default' | 'success' | 'warning' | 'info'> = {
  messageReceived: 'info',
  orderStatusChanged: 'success',
  scheduled: 'warning',
  newCustomer: 'default',
};

function SkeletonFlowRow() {
  return (
    <div className="animate-pulse p-4 bg-card rounded-2xl border border-border">
      <div className="flex items-center gap-2 mb-2">
        <div className="h-4 bg-muted rounded w-40" />
        <div className="h-5 bg-muted rounded-full w-20" />
      </div>
      <div className="h-3 bg-muted rounded w-20" />
    </div>
  );
}

export default function FlowsTab() {
  const navigate = useNavigate();
  const notify = useNotify();
  const { data: flows, isLoading } = useGetWhatsappFlowsQuery();
  const [createFlow, { isLoading: isCreating }] = useCreateWhatsappFlowMutation();
  const [updateFlow] = useUpdateWhatsappFlowMutation();
  const [deleteFlow, { isLoading: isDeleting }] = useDeleteWhatsappFlowMutation();
  const [duplicateFlow] = useDuplicateWhatsappFlowMutation();
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleCreate = async () => {
    try {
      const result = await createFlow({
        name: 'Novo Fluxo',
        triggerType: 'messageReceived',
        triggerConfig: {},
        nodes: [
          {
            id: 'trigger-1',
            type: 'trigger',
            position: { x: 250, y: 50 },
            data: {
              label: 'Mensagem Recebida',
              triggerType: 'messageReceived',
              triggerConfig: {},
            },
          },
        ],
        edges: [],
      }).unwrap();
      navigate(`/admin/whatsapp/flows/${result.id}`);
    } catch {
      notify.error('Erro ao criar fluxo');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateFlow(id).unwrap();
      notify.success('Fluxo duplicado com sucesso');
    } catch {
      notify.error('Erro ao duplicar fluxo');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await deleteFlow(deleteConfirm).unwrap();
      notify.success('Fluxo excluido');
      setDeleteConfirm(null);
    } catch {
      notify.error('Erro ao excluir fluxo');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <SkeletonFlowRow key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleCreate} loading={isCreating}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Fluxo
        </Button>
      </div>

      {!flows?.length ? (
        <EmptyState
          icon={<Workflow className="w-8 h-8" />}
          title="Nenhum fluxo criado"
          description="Crie fluxos automatizados de WhatsApp. Um fluxo define quando e como sua loja responde automaticamente para seus clientes."
        />
      ) : (
        <div className="space-y-3">
          {flows.map((flow: any) => (
            <Card key={flow.id} className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-foreground text-sm">{flow.name}</h3>
                    <Badge variant={TRIGGER_VARIANTS[flow.triggerType] || 'default'}>
                      {TRIGGER_LABELS[flow.triggerType] || flow.triggerType}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {flow.nodes?.length || 0} etapas
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{flow.isActive ? 'Ativo' : 'Inativo'}</span>
                    <Toggle
                      checked={flow.isActive}
                      onChange={(checked) =>
                        updateFlow({ id: flow.id, data: { isActive: checked } })
                      }
                    />
                  </div>
                  <button
                    onClick={() => navigate(`/admin/whatsapp/flows/${flow.id}`)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDuplicate(flow.id)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(flow.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Excluir Fluxo"
        message="Tem certeza que deseja excluir este fluxo? Esta ação não pode ser desfeita."
        loading={isDeleting}
      />
    </div>
  );
}
