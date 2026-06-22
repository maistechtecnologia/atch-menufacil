import React, { useState } from 'react';
import {
  Star,
  MessageSquare,
  TrendingUp,
  Send,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { ListPageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import {
  useGetAdminReviewsQuery,
  useGetReviewStatsQuery,
  useReplyToReviewMutation,
} from '@/api/adminApi';
import { cn } from '@/utils/cn';
import { useNotify } from '@/hooks/useNotify';

function StarDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            iconSize,
            star <= rating
              ? 'fill-amber-400 text-amber-400'
              : 'text-muted-foreground/30',
          )}
        />
      ))}
    </div>
  );
}

function ratingVariant(rating: number): 'success' | 'warning' | 'danger' {
  if (rating >= 4) return 'success';
  if (rating === 3) return 'warning';
  return 'danger';
}

export default function ReviewList() {
  const [filterRating, setFilterRating] = useState<number | undefined>();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const notify = useNotify();

  const { data: reviewsData, isLoading } = useGetAdminReviewsQuery({
    rating: filterRating,
  });
  const { data: stats, isLoading: loadingStats } = useGetReviewStatsQuery();
  const [replyToReview, { isLoading: replying }] = useReplyToReviewMutation();

  const reviews = reviewsData?.data || [];

  const handleReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      await replyToReview({ id: reviewId, reply: replyText.trim() }).unwrap();
      notify.success('Resposta enviada!');
      setReplyText('');
      setExpandedId(null);
    } catch {
      notify.error('Erro ao enviar resposta');
    }
  };

  if (isLoading) return <ListPageSkeleton />;

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Avaliações"
        description="Gerencie as avaliações dos seus clientes"
      />

      {/* Stats cards */}
      {!loadingStats && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-medium text-muted-foreground">Nota média</span>
            </div>
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {stats.averageRating}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Total</span>
            </div>
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {stats.totalReviews}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-medium text-muted-foreground">NPS</span>
            </div>
            <p
              className={cn(
                'text-2xl font-bold tabular-nums',
                stats.npsScore >= 0 ? 'text-emerald-600' : 'text-red-600',
              )}
            >
              {stats.npsScore}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-2">
              <span className="text-xs font-medium text-muted-foreground">Por estrela</span>
            </div>
            <div className="flex items-end gap-2">
              {[5, 4, 3, 2, 1].map((star) => (
                <div key={star} className="text-center">
                  <p className="text-xs font-semibold text-foreground tabular-nums">
                    {stats.byStar[star]}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{star}★</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Rating filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterRating(undefined)}
          className={cn(
            'px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors',
            !filterRating
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card border-border text-muted-foreground hover:border-primary hover:text-foreground',
          )}
        >
          Todas
        </button>
        {[5, 4, 3, 2, 1].map((star) => (
          <button
            key={star}
            onClick={() => setFilterRating(star)}
            className={cn(
              'px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors inline-flex items-center gap-1',
              filterRating === star
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card border-border text-muted-foreground hover:border-primary hover:text-foreground',
            )}
          >
            {star}
            <Star className="w-3 h-3 fill-current" />
          </button>
        ))}
      </div>

      {/* Reviews list */}
      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={<MessageSquare className="w-6 h-6" />}
            title="Nenhuma avaliação encontrada"
            description={
              filterRating
                ? `Não há avaliações com ${filterRating} estrela${filterRating !== 1 ? 's' : ''}.`
                : 'Ainda não há avaliações registradas para este estabelecimento.'
            }
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Avaliação
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Comentário
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Data
                  </th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {reviews.map((review: any) => (
                  <React.Fragment key={review.id}>
                    <tr
                      className="group hover:bg-muted/40 transition-colors duration-100"
                    >
                      {/* Customer */}
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-medium text-foreground leading-snug">
                            {review.customerName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Pedido #{review.orderNumber}
                          </p>
                        </div>
                      </td>

                      {/* Rating stars */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <StarDisplay rating={review.rating} />
                          <Badge variant={ratingVariant(review.rating)}>
                            {review.rating}/5
                          </Badge>
                        </div>
                      </td>

                      {/* Comment */}
                      <td className="px-5 py-4 max-w-[280px]">
                        {review.comment ? (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {review.comment}
                          </p>
                        ) : (
                          <span className="text-xs text-muted-foreground/50 italic">
                            Sem comentário
                          </span>
                        )}
                      </td>

                      {/* Reply status */}
                      <td className="px-5 py-4">
                        {review.reply ? (
                          <Badge variant="success">Respondida</Badge>
                        ) : (
                          <Badge variant="warning">Pendente</Badge>
                        )}
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4 text-sm text-muted-foreground tabular-nums whitespace-nowrap">
                        {new Date(review.createdAt).toLocaleDateString('pt-BR')}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            onClick={() =>
                              setExpandedId(expandedId === review.id ? null : review.id)
                            }
                            className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            title={expandedId === review.id ? 'Fechar' : 'Ver detalhes'}
                          >
                            {expandedId === review.id ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded detail row */}
                    {expandedId === review.id && (
                      <tr key={`${review.id}-detail`} className="bg-muted/20">
                        <td colSpan={6} className="px-5 py-4">
                          <div className="space-y-3">
                            {/* Full comment */}
                            {review.comment && (
                              <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                  Comentário completo
                                </p>
                                <p className="text-sm text-foreground">{review.comment}</p>
                              </div>
                            )}

                            {/* Existing reply */}
                            {review.reply && (
                              <div className="rounded-xl bg-primary/5 border border-primary/20 p-3">
                                <p className="text-xs font-semibold text-primary mb-1">
                                  Sua resposta
                                </p>
                                <p className="text-sm text-foreground">{review.reply}</p>
                                <p className="text-xs text-muted-foreground mt-1.5">
                                  {new Date(review.repliedAt).toLocaleDateString('pt-BR')}
                                </p>
                              </div>
                            )}

                            {/* Reply form (only if no reply yet) */}
                            {!review.reply && (
                              <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                  Responder avaliação
                                </p>
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    placeholder="Escreva uma resposta..."
                                    className="flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleReply(review.id);
                                    }}
                                  />
                                  <button
                                    onClick={() => handleReply(review.id)}
                                    disabled={replying || !replyText.trim()}
                                    className="px-3 py-2 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 active:scale-95"
                                  >
                                    {replying ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <Send className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="px-5 py-2.5 border-t border-border/60 bg-muted/20">
            <span className="text-xs text-muted-foreground">
              {reviews.length} avaliação{reviews.length !== 1 ? 'ões' : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
