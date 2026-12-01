import { useState, useCallback, useEffect, useRef } from 'react';
import { store } from '@/store';
import { baseApi } from '@/api/baseApi';
import { env } from '@/config/env';
import { toCamelKeys } from '@/lib/keyCase';
import { getDb, EVENTO_FILA_OFFLINE } from '@/lib/offlineDb';

interface PendingOrder {
  id: string;
  data: string;
  created_at: number;
  retry_count: number;
  last_error: string | null;
}

/** Envio em andamento, compartilhado entre as telas que usam o hook. */
let enviando = false;

function avisarMudancaNaFila() {
  window.dispatchEvent(new Event(EVENTO_FILA_OFFLINE));
}

export function useOfflineOrders() {
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const montadoRef = useRef(true);

  const refreshCount = useCallback(async () => {
    try {
      const db = await getDb();
      const rows = await db.select<{ count: number }[]>(
        'SELECT COUNT(*) as count FROM offline_orders',
      );
      if (montadoRef.current) setPendingCount(rows[0]?.count ?? 0);
    } catch {
      // Sem banco local (ex.: rodando no navegador, fora do Tauri)
    }
  }, []);

  // Carrega a contagem e acompanha a fila quando outra tela muda
  useEffect(() => {
    montadoRef.current = true;
    refreshCount();
    window.addEventListener(EVENTO_FILA_OFFLINE, refreshCount);
    return () => {
      montadoRef.current = false;
      window.removeEventListener(EVENTO_FILA_OFFLINE, refreshCount);
    };
  }, [refreshCount]);

  /** Guarda o pedido (nos nomes em snake_case das telas) para enviar quando a conexão voltar. */
  const queueOrder = useCallback(async (orderData: any) => {
    const db = await getDb();
    const id = `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await db.execute(
      'INSERT INTO offline_orders (id, data, created_at, retry_count) VALUES ($1, $2, $3, 0)',
      [id, JSON.stringify(orderData), Date.now()],
    );
    avisarMudancaNaFila();
    return id;
  }, []);

  const getPendingOrders = useCallback(async (): Promise<PendingOrder[]> => {
    try {
      const db = await getDb();
      return await db.select<PendingOrder[]>(
        'SELECT * FROM offline_orders ORDER BY created_at ASC',
      );
    } catch {
      return [];
    }
  }, []);

  const syncPendingOrders = useCallback(async () => {
    if (enviando) return;
    enviando = true;
    setIsSyncing(true);

    try {
      const db = await getDb();
      const pending = await getPendingOrders();
      if (pending.length === 0) return;

      const { token, tenantSlug } = store.getState().auth;
      if (!token || !tenantSlug) return;

      const headers: Record<string, string> = {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-Slug': tenantSlug,
        'Content-Type': 'application/json',
      };

      let enviados = 0;
      for (const order of pending) {
        try {
          const res = await fetch(`${env.apiUrl}/orders/admin`, {
            method: 'POST',
            headers,
            // O pedido foi guardado com os nomes antigos; a API Java espera camelCase.
            body: JSON.stringify(toCamelKeys(JSON.parse(order.data))),
          });

          if (res.ok) {
            await db.execute('DELETE FROM offline_orders WHERE id = $1', [order.id]);
            enviados++;
          } else {
            const errText = await res.text().catch(() => `HTTP ${res.status}`);
            await db.execute(
              'UPDATE offline_orders SET retry_count = retry_count + 1, last_error = $1 WHERE id = $2',
              [errText, order.id],
            );
          }
        } catch (err) {
          // Continua sem conexão: para aqui e tenta de novo na próxima rodada, na mesma ordem.
          await db.execute(
            'UPDATE offline_orders SET retry_count = retry_count + 1, last_error = $1 WHERE id = $2',
            [String(err), order.id],
          );
          break;
        }
      }

      if (enviados > 0) {
        store.dispatch(baseApi.util.invalidateTags(['Orders', 'CashRegister', 'Dashboard']));
      }
    } catch (err) {
      console.error('[OfflineOrders] Sync failed:', err);
    } finally {
      enviando = false;
      if (montadoRef.current) setIsSyncing(false);
      avisarMudancaNaFila();
    }
  }, [getPendingOrders]);

  const removeOrder = useCallback(async (id: string) => {
    try {
      const db = await getDb();
      await db.execute('DELETE FROM offline_orders WHERE id = $1', [id]);
      avisarMudancaNaFila();
    } catch (err) {
      console.error('[OfflineOrders] Failed to remove order:', err);
    }
  }, []);

  return {
    pendingCount,
    isSyncing,
    queueOrder,
    getPendingOrders,
    syncPendingOrders,
    removeOrder,
    refreshCount,
  };
}
