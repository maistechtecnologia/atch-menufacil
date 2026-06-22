import type { Node } from '@xyflow/react';
import { Plus, Trash2, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { cn } from '@/utils/cn';
import { useGetWhatsappTemplatesQuery } from '@/api/adminApi';

interface NodeConfigPanelProps {
  selectedNode: Node | null;
  onUpdateNode: (id: string, data: Record<string, unknown>) => void;
  onClose: () => void;
  className?: string;
}

const CONDITION_FIELDS = [
  { value: 'storeStatus', label: 'Status da loja' },
  { value: 'lastInput', label: 'Ultima resposta' },
  { value: 'customer.isRegistered', label: 'Cliente cadastrado' },
  { value: 'customer.loyaltyPoints', label: 'Pontos de fidelidade' },
  { value: 'lastOrder.total', label: 'Total do pedido' },
  { value: 'lastOrder.status', label: 'Status do pedido' },
  { value: 'currentHour', label: 'Hora atual' },
  { value: 'currentDay', label: 'Dia da semana' },
];

const CONDITION_OPERATORS = [
  { value: 'eq', label: 'Igual a' },
  { value: 'neq', label: 'Diferente de' },
  { value: 'gt', label: 'Maior que' },
  { value: 'lt', label: 'Menor que' },
  { value: 'contains', label: 'Contém' },
  { value: 'notContains', label: 'Não contém' },
];

const CHECK_TYPES = [
  { value: 'isRegistered', label: 'Cadastrado' },
  { value: 'hasRecentOrder', label: 'Pedido recente' },
  { value: 'loyaltyPointsGt', label: 'Pontos fidelidade maior que' },
];

const NODE_TITLES: Record<string, string> = {
  trigger: 'Gatilho',
  sendMessage: 'Enviar Mensagem',
  sendMedia: 'Enviar Midia',
  sendMenuLink: 'Enviar Cardapio',
  delay: 'Delay',
  waitInput: 'Aguardar Resposta',
  condition: 'Condicao',
  checkHours: 'Verificar Horario',
  checkCustomer: 'Verificar Cliente',
  lookupOrder: 'Consultar Pedido',
  transferHuman: 'Transferir p/ Atendente',
  sendMenu: 'Menu Interativo',
  sendPayment: 'Enviar Pagamento',
  checkPaymentMethod: 'Verificar Pagamento',
};

function SendMessageConfig({ data, updateData }: { data: Record<string, any>; updateData: (key: string, value: unknown) => void }) {
  const { data: templates } = useGetWhatsappTemplatesQuery();

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Usar template salvo</label>
        <Select
          value=""
          onChange={(e) => {
            const tpl = templates?.find((t: any) => t.id === e.target.value);
            if (tpl) {
              updateData('content', tpl.content);
            }
          }}
        >
          <option value="">Selecionar template...</option>
          {templates?.map((t: any) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Conteudo da mensagem</label>
        <Textarea
          rows={6}
          value={(data.content as string) || ''}
          onChange={(e) => updateData('content', e.target.value)}
          placeholder="Digite a mensagem ou selecione um template..."
        />
        <p className="text-xs text-muted-foreground mt-1">
          Variaveis: {'{{customerName}}'}, {'{{orderNumber}}'}, {'{{total}}'}, {'{{storeName}}'}, {'{{storeHoursToday}}'}, {'{{itemsList}}'}
        </p>
      </div>
    </div>
  );
}

interface MenuOption {
  id: string;
  title: string;
  description: string;
}

function SendMenuConfig({ data, updateData }: { data: Record<string, any>; updateData: (key: string, value: unknown) => void }) {
  const options = (data.options as MenuOption[]) || [];

  const addOption = () => {
    const newOption: MenuOption = {
      id: `opt_${Date.now()}`,
      title: '',
      description: '',
    };
    updateData('options', [...options, newOption]);
  };

  const updateOption = (index: number, field: keyof MenuOption, value: string) => {
    const updated = options.map((opt, i) =>
      i === index ? { ...opt, [field]: value } : opt,
    );
    updateData('options', updated);
  };

  const removeOption = (index: number) => {
    updateData('options', options.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Título do menu</label>
        <Input
          value={(data.title as string) || ''}
          onChange={(e) => updateData('title', e.target.value)}
          placeholder="Ex: Menu de opções"
        />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Descricao</label>
        <Textarea
          rows={2}
          value={(data.description as string) || ''}
          onChange={(e) => updateData('description', e.target.value)}
          placeholder="Selecione uma das opções abaixo:"
        />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Texto do botao</label>
        <Input
          value={(data.buttonText as string) || 'Ver opções'}
          onChange={(e) => updateData('buttonText', e.target.value)}
          placeholder="Ver opções"
        />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Timeout (minutos)</label>
        <Input
          type="number"
          min={1}
          value={(data.timeoutMinutes as number) || 5}
          onChange={(e) => updateData('timeoutMinutes', parseInt(e.target.value) || 5)}
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-foreground">Opcoes do menu</label>
          <button
            onClick={addOption}
            className="flex items-center gap-1 text-xs text-primary hover:text-primary-dark transition-colors"
          >
            <Plus className="w-3 h-3" /> Adicionar
          </button>
        </div>
        {options.length === 0 && (
          <p className="text-xs text-muted-foreground">Nenhuma opção adicionada.</p>
        )}
        <div className="space-y-3">
          {options.map((opt, index) => (
            <div key={opt.id} className="p-3 bg-muted/50 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">Opcao {index + 1}</span>
                <button
                  onClick={() => removeOption(index)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <Input
                value={opt.title}
                onChange={(e) => updateOption(index, 'title', e.target.value)}
                placeholder="Título da opção"
                className="text-xs"
              />
              <Input
                value={opt.description}
                onChange={(e) => updateOption(index, 'description', e.target.value)}
                placeholder="Descricao (opcional)"
                className="text-xs"
              />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Apos o cliente selecionar, a resposta ficara disponível em {'{{lastInput}}'}.
        </p>
      </div>
    </div>
  );
}

export function NodeConfigPanel({ selectedNode, onUpdateNode, onClose, className }: NodeConfigPanelProps) {
  if (!selectedNode) return null;

  const nodeType = selectedNode.type || '';
  const data = selectedNode.data as Record<string, any>;

  const updateData = (key: string, value: unknown) => {
    onUpdateNode(selectedNode.id, { ...data, [key]: value });
  };

  const updateNestedData = (parentKey: string, key: string, value: unknown) => {
    const parent = (data[parentKey] as Record<string, unknown>) || {};
    onUpdateNode(selectedNode.id, { ...data, [parentKey]: { ...parent, [key]: value } });
  };

  const renderConfig = () => {
    switch (nodeType) {
      case 'trigger': {
        const triggerType = (data.triggerType as string) || 'messageReceived';
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Tipo de gatilho</label>
              <Select
                value={triggerType}
                onChange={(e) => updateData('triggerType', e.target.value)}
              >
                <option value="messageReceived">Mensagem recebida</option>
                <option value="orderStatusChanged">Status do pedido alterado</option>
                <option value="scheduled">Agendado</option>
                <option value="newCustomer">Novo cliente</option>
              </Select>
            </div>
            {triggerType === 'messageReceived' && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Palavras-chave (separadas por virgula)
                </label>
                <Input
                  value={(data.triggerConfig as any)?.keywords?.join(', ') || ''}
                  onChange={(e) =>
                    updateNestedData(
                      'triggerConfig',
                      'keywords',
                      e.target.value.split(',').map((k: string) => k.trim()).filter(Boolean),
                    )
                  }
                  placeholder="oi, ola, menu"
                />
              </div>
            )}
            {triggerType === 'scheduled' && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Cron expression</label>
                <Input
                  value={(data.triggerConfig as any)?.cron || ''}
                  onChange={(e) => updateNestedData('triggerConfig', 'cron', e.target.value)}
                  placeholder="0 9 * * *"
                />
              </div>
            )}
            {triggerType === 'orderStatusChanged' && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Status (separados por virgula)</label>
                <Input
                  value={(data.triggerConfig as any)?.statuses?.join(', ') || ''}
                  onChange={(e) =>
                    updateNestedData(
                      'triggerConfig',
                      'statuses',
                      e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean),
                    )
                  }
                  placeholder="confirmed, preparing, ready"
                />
              </div>
            )}
          </div>
        );
      }

      case 'sendMessage':
        return <SendMessageConfig data={data} updateData={updateData} />;

      case 'sendMedia':
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">URL da midia</label>
              <Input
                value={(data.mediaUrl as string) || ''}
                onChange={(e) => updateData('mediaUrl', e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Legenda</label>
              <Textarea
                rows={3}
                value={(data.caption as string) || ''}
                onChange={(e) => updateData('caption', e.target.value)}
                placeholder="Legenda da midia..."
              />
            </div>
          </div>
        );

      case 'delay':
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Minutos de espera</label>
              <Input
                type="number"
                min={1}
                value={(data.minutes as number) || 1}
                onChange={(e) => updateData('minutes', parseInt(e.target.value) || 1)}
              />
            </div>
          </div>
        );

      case 'waitInput':
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Timeout (minutos)</label>
              <Input
                type="number"
                min={1}
                value={(data.timeoutMinutes as number) || 5}
                onChange={(e) => updateData('timeoutMinutes', parseInt(e.target.value) || 5)}
              />
            </div>
          </div>
        );

      case 'condition':
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Campo</label>
              <Select
                value={(data.field as string) || ''}
                onChange={(e) => updateData('field', e.target.value)}
              >
                <option value="">Selecionar...</option>
                {CONDITION_FIELDS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Operador</label>
              <Select
                value={(data.operator as string) || 'eq'}
                onChange={(e) => updateData('operator', e.target.value)}
              >
                {CONDITION_OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Valor</label>
              <Input
                value={(data.value as string) || ''}
                onChange={(e) => updateData('value', e.target.value)}
                placeholder="Valor para comparacao"
              />
            </div>
          </div>
        );

      case 'checkCustomer': {
        const checkType = (data.checkType as string) || 'isRegistered';
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Tipo de verificacao</label>
              <Select
                value={checkType}
                onChange={(e) => updateData('checkType', e.target.value)}
              >
                {CHECK_TYPES.map((ct) => (
                  <option key={ct.value} value={ct.value}>
                    {ct.label}
                  </option>
                ))}
              </Select>
            </div>
            {checkType === 'loyaltyPointsGt' && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Valor mínimo de pontos</label>
                <Input
                  type="number"
                  min={0}
                  value={(data.value as number) || 0}
                  onChange={(e) => updateData('value', parseInt(e.target.value) || 0)}
                />
              </div>
            )}
          </div>
        );
      }

      case 'sendMenu':
        return <SendMenuConfig data={data} updateData={updateData} />;

      case 'sendPayment': {
        const paymentType = (data.paymentType as string) || 'pixQrcode';
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Tipo de pagamento</label>
              <Select
                value={paymentType}
                onChange={(e) => updateData('paymentType', e.target.value)}
              >
                <option value="pixQrcode">PIX QR Code</option>
                <option value="pixCopyPaste">PIX Copia e Cola</option>
                <option value="paymentLink">Link de Pagamento</option>
                <option value="boleto">Boleto</option>
              </Select>
            </div>
            {(paymentType === 'pixQrcode' || paymentType === 'pixCopyPaste') && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Chave PIX</label>
                <Input
                  value={(data.pixKey as string) || ''}
                  onChange={(e) => updateData('pixKey', e.target.value)}
                  placeholder="CPF, CNPJ, email ou chave aleatoria"
                />
              </div>
            )}
            {paymentType === 'paymentLink' && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">URL do pagamento</label>
                <Input
                  value={(data.paymentUrl as string) || ''}
                  onChange={(e) => updateData('paymentUrl', e.target.value)}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Use {'{{orderNumber}}'} e {'{{total}}'} na URL se suportado pelo gateway.
                </p>
              </div>
            )}
            {paymentType === 'boleto' && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">URL do boleto</label>
                <Input
                  value={(data.paymentUrl as string) || ''}
                  onChange={(e) => updateData('paymentUrl', e.target.value)}
                  placeholder="https://..."
                />
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Mensagem personalizada</label>
              <Textarea
                rows={4}
                value={(data.content as string) || ''}
                onChange={(e) => updateData('content', e.target.value)}
                placeholder="Mensagem enviada junto com os dados de pagamento..."
              />
              <p className="text-xs text-muted-foreground mt-1">
                Variaveis: {'{{customerName}}'}, {'{{orderNumber}}'}, {'{{total}}'}, {'{{pixKey}}'}, {'{{paymentUrl}}'}
              </p>
            </div>
          </div>
        );
      }

      case 'checkPaymentMethod':
        return (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Método de pagamento</label>
              <Select
                value={(data.paymentMethod as string) || 'pix'}
                onChange={(e) => updateData('paymentMethod', e.target.value)}
              >
                <option value="pix">PIX</option>
                <option value="credit_card">Cartão de Crédito</option>
                <option value="debit_card">Cartão de Débito</option>
                <option value="cash">Dinheiro</option>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              Se o pagamento for o método selecionado, segue pela saida &quot;Sim&quot;. Caso contrário, pela saida &quot;Nao&quot;.
              {'\n'}Para PIX, a chave configurada nas configurações do tenant sera injetada em {'{{pixKey}}'}.
            </p>
          </div>
        );

      case 'checkHours':
      case 'lookupOrder':
      case 'sendMenuLink':
      case 'transferHuman':
        return (
          <p className="text-sm text-muted-foreground italic">
            Este componente não possui configurações adicionais.
          </p>
        );

      default:
        return null;
    }
  };

  return (
    <div className={cn('w-80 bg-card border-l border-border overflow-y-auto', className)}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground">
          {NODE_TITLES[nodeType] || 'Configuracao'}
        </h3>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-4 space-y-1">{renderConfig()}</div>
    </div>
  );
}
