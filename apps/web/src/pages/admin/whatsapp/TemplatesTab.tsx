import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Toggle } from '@/components/ui/Toggle';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  useGetWhatsappTemplatesQuery,
  useUpdateWhatsappTemplateMutation,
  useDeleteWhatsappTemplateMutation,
} from '@/api/adminApi';
import TemplateFormModal from './TemplateFormModal';

const TYPE_LABELS: Record<string, string> = {
  welcome: 'Boas-vindas',
  orderConfirmed: 'Pedido Confirmado',
  orderPreparing: 'Em Preparo',
  orderReady: 'Pronto',
  orderOutForDelivery: 'Saiu p/ Entrega',
  orderDelivered: 'Entregue',
  orderCancelled: 'Cancelado',
  marketing: 'Marketing',
  custom: 'Personalizado',
};

const TYPE_VARIANTS: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  welcome: 'info',
  orderConfirmed: 'success',
  orderPreparing: 'warning',
  orderReady: 'success',
  orderOutForDelivery: 'info',
  orderDelivered: 'success',
  orderCancelled: 'danger',
  marketing: 'default',
  custom: 'default',
};

function SkeletonCard() {
  return (
    <div className="animate-pulse p-4 bg-card rounded-2xl border border-border">
      <div className="flex items-center gap-2 mb-2">
        <div className="h-4 bg-muted rounded w-32" />
        <div className="h-5 bg-muted rounded-full w-16" />
      </div>
      <div className="h-3 bg-muted rounded w-3/4" />
    </div>
  );
}

export default function TemplatesTab() {
  const { data: templates, isLoading } = useGetWhatsappTemplatesQuery();
  const [updateTemplate] = useUpdateWhatsappTemplateMutation();
  const [deleteTemplate] = useDeleteWhatsappTemplateMutation();
  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        {templates?.length ? (
          <span className="text-sm text-muted-foreground">
            {templates.length} template{templates.length !== 1 ? 's' : ''}
          </span>
        ) : null}
        <Button onClick={() => { setEditingTemplate(null); setFormOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Template
        </Button>
      </div>

      {!templates?.length ? (
        <EmptyState
          title="Nenhum template"
          description="Crie templates para enviar mensagens automáticas no pedido confirmado, em preparo, pronto para retirada e outros momentos."
        />
      ) : (
        <div className="space-y-3">
          {templates.map((t: any) => (
            <Card key={t.id} className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-foreground text-sm">{t.name}</h3>
                    <Badge variant={TYPE_VARIANTS[t.type] || 'default'}>
                      {TYPE_LABELS[t.type] || t.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-1">{t.content}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Toggle
                    checked={t.isActive}
                    onChange={(checked) => updateTemplate({ id: t.id, data: { isActive: checked } })}
                  />
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditingTemplate(t); setFormOpen(true); }}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(t.id)}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <TemplateFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditingTemplate(null); }}
        template={editingTemplate}
      />

      <ConfirmDialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => { if (deleteConfirm) deleteTemplate(deleteConfirm); setDeleteConfirm(null); }}
        title="Excluir Template"
        message="Tem certeza que deseja excluir este template?"
      />
    </div>
  );
}
