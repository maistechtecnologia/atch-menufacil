import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/utils/cn';
import { formatPhone } from '@/utils/formatPhone';
import {
  useGetWhatsappConversationsQuery,
  useGetWhatsappMessagesQuery,
  useSendWhatsappMessageMutation,
} from '@/api/adminApi';
import { useAppSelector } from '@/store/hooks';
import { io } from 'socket.io-client';
import { env } from '@/config/env';

const WHATSAPP_MESSAGE_NEW = 'whatsapp:message-new';

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?'
  );
}

function formatConvTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  return isToday
    ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function SkeletonRow() {
  return (
    <div className="animate-pulse flex items-center gap-3 p-4">
      <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3 bg-muted rounded w-3/4" />
        <div className="h-2.5 bg-muted rounded w-1/2" />
      </div>
    </div>
  );
}

export default function ConversationsTab() {
  const [selectedConv, setSelectedConv] = useState<{ phone: string; customerName?: string } | null>(null);
  const { data: conversations } = useGetWhatsappConversationsQuery();

  const handleSelect = (phone: string) => {
    const conv = conversations?.find((c: any) => c.phone === phone);
    setSelectedConv({ phone, customerName: conv?.customer?.name });
  };

  return (
    <div className="flex gap-4 h-[calc(100vh-280px)] min-h-[400px]">
      <Card className={cn('w-80 shrink-0 overflow-y-auto', selectedConv && 'hidden lg:block')}>
        <ConversationList selectedPhone={selectedConv?.phone ?? null} onSelect={handleSelect} />
      </Card>

      <Card className={cn('flex-1 flex flex-col', !selectedConv && 'hidden lg:flex')}>
        {selectedConv ? (
          <ChatArea phone={selectedConv.phone} customerName={selectedConv.customerName} onBack={() => setSelectedConv(null)} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState title="Selecione uma conversa" description="Selecione uma conversa para começar a responder seus clientes." />
          </div>
        )}
      </Card>
    </div>
  );
}

function ConversationList({ selectedPhone, onSelect }: { selectedPhone: string | null; onSelect: (phone: string) => void }) {
  const { data: conversations, isLoading } = useGetWhatsappConversationsQuery();

  if (isLoading) {
    return (
      <div>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (!conversations?.length) {
    return (
      <div className="p-4">
        <EmptyState title="Sem conversas" description="As conversas com seus clientes aparecerão aqui." />
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {conversations.map((conv: any) => (
        <button
          key={conv.phone}
          onClick={() => onSelect(conv.phone)}
          className={cn(
            'w-full text-left p-4 hover:bg-muted transition-colors',
            selectedPhone === conv.phone && 'bg-primary/10 border-l-[3px] border-primary',
          )}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <span className="text-xs font-semibold text-primary">
                {getInitials(conv.customer?.name || conv.phone)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <div className="flex flex-col min-w-0">
                  {conv.customer?.name && (
                    <span className="font-medium text-sm text-foreground truncate">{conv.customer.name}</span>
                  )}
                  <span
                    className={cn(
                      'text-sm truncate',
                      conv.customer?.name ? 'text-xs text-muted-foreground' : 'font-medium text-foreground',
                    )}
                  >
                    {formatPhone(conv.phone)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {conv?.unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                  )}
                  <span className="text-xs text-muted-foreground">
                    {formatConvTime(conv.lastMessageAt)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {conv.lastDirection === 'outbound' && 'Você: '}
                {conv.lastMessage}
              </p>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

function ChatArea({ phone, customerName, onBack }: { phone: string; customerName?: string; onBack: () => void }) {
  const { data: messages, isLoading, refetch } = useGetWhatsappMessagesQuery(phone);
  const [sendMessage, { isLoading: sending }] = useSendWhatsappMessageMutation();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const tenantId = useAppSelector((state) => state.adminAuth.user?.tenantId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!tenantId) return;
    const apiUrl = env.wsUrl;
    const socket = io(apiUrl, { transports: ['websocket'] });
    socket.emit('join:tenant-whatsapp', { tenantId });
    socket.on(WHATSAPP_MESSAGE_NEW, (msg: any) => {
      if (msg.customerPhone === phone) refetch();
    });
    return () => {
      socket.disconnect();
    };
  }, [tenantId, phone, refetch]);

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text) return;
    setInputValue('');
    await sendMessage({ phone, content: text });
    refetch();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <SkeletonRow />
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <button onClick={onBack} className="lg:hidden text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <MessageCircle className="w-5 h-5 text-primary" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0" />
        <div className="flex flex-col min-w-0">
          <span className="font-medium text-foreground">{customerName || formatPhone(phone)}</span>
          {customerName && (
            <span className="text-xs text-muted-foreground">{formatPhone(phone)}</span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages?.map((msg: any) => (
          <div
            key={msg.id}
            className={cn(
              'max-w-[75%] rounded-2xl px-4 py-2',
              msg.direction === 'outbound'
                ? 'ml-auto bg-primary text-primary-foreground rounded-br-sm'
                : 'mr-auto bg-muted text-foreground rounded-bl-sm',
            )}
          >
            <p className="text-sm">{msg.content}</p>
            <p
              className={cn(
                'text-xs mt-1',
                msg.direction === 'outbound' ? 'text-primary-foreground/70' : 'text-muted-foreground',
              )}
            >
              {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Digite sua mensagem..."
            className="flex-1"
          />
          <div className="shrink-0">
            <Button onClick={handleSend} disabled={!inputValue.trim() || sending} loading={sending}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
