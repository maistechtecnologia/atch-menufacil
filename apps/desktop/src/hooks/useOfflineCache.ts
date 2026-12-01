import { useState, useCallback, useEffect, useRef } from 'react';
import { store } from '@/store';
import { env } from '@/config/env';
import { toSnakeKeys } from '@/lib/keyCase';
import { getDb, readCache, type CacheTable } from '@/lib/offlineDb';

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

async function setSyncMeta(key: string, value: string) {
  const database = await getDb();
  await database.execute(
    'INSERT OR REPLACE INTO sync_meta (key, value) VALUES ($1, $2)',
    [key, value],
  );
}

async function getSyncMeta(key: string): Promise<string | null> {
  const database = await getDb();
  const rows = await database.select<{ value: string }[]>(
    'SELECT value FROM sync_meta WHERE key = $1',
    [key],
  );
  return rows.length > 0 ? rows[0].value : null;
}

/** Troca o conteúdo da tabela pelo que veio da API (só se veio uma lista). */
async function replaceCache(table: CacheTable, res: PromiseSettledResult<Response>) {
  if (res.status !== 'fulfilled' || !res.value.ok) return false;
  const rows = toSnakeKeys(await res.value.json());
  if (!Array.isArray(rows)) return false;
  const database = await getDb();
  const now = Date.now();
  await database.execute(`DELETE FROM ${table}`);
  for (const row of rows) {
    await database.execute(
      `INSERT OR REPLACE INTO ${table} (id, data, updated_at) VALUES ($1, $2, $3)`,
      [row.id, JSON.stringify(row), now],
    );
  }
  return true;
}

export function useOfflineCache() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const syncingRef = useRef(false);

  // Load last sync time on mount
  useEffect(() => {
    getSyncMeta('last_sync').then((val) => {
      if (val) setLastSyncTime(val);
    }).catch(() => {});
  }, []);

  const syncCache = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncStatus('syncing');

    try {
      const { token, tenantSlug } = store.getState().auth;

      if (!token || !tenantSlug) {
        setSyncStatus('error');
        return;
      }

      const headers: Record<string, string> = {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-Slug': tenantSlug,
      };

      // Mesmo endereço do resto do app (VITE_API_URL); '/api' fixo não chega na API no app instalado.
      const responses = await Promise.allSettled([
        fetch(`${env.apiUrl}/products/all`, { headers }),
        fetch(`${env.apiUrl}/categories/all`, { headers }),
        fetch(`${env.apiUrl}/customers`, { headers }),
      ]);
      const [productsRes, categoriesRes, customersRes] = responses;

      const results = [
        await replaceCache('products_cache', productsRes),
        await replaceCache('categories_cache', categoriesRes),
        await replaceCache('customers_cache', customersRes),
      ];

      if (results.every((ok) => !ok)) {
        // Nenhuma resposta: sem conexão. Resposta com erro: problema na API ou no login.
        const semResposta = responses.every((r) => r.status === 'rejected');
        setSyncStatus(semResposta ? 'offline' : 'error');
        return;
      }

      const syncTime = new Date().toISOString();
      await setSyncMeta('last_sync', syncTime);
      setLastSyncTime(syncTime);
      setSyncStatus(results.every(Boolean) ? 'synced' : 'error');
    } catch (err) {
      console.error('[OfflineCache] Sync failed:', err);
      setSyncStatus('offline');
    } finally {
      syncingRef.current = false;
    }
  }, []);

  const getProductsFromCache = useCallback(
    () => readCache('products_cache').catch(() => [] as any[]),
    [],
  );
  const getCategoriesFromCache = useCallback(
    () => readCache('categories_cache').catch(() => [] as any[]),
    [],
  );
  const getCustomersFromCache = useCallback(
    () => readCache('customers_cache').catch(() => [] as any[]),
    [],
  );

  // Auto-sync every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      syncCache();
    }, 5 * 60 * 1000);

    // Initial sync after a short delay
    const timeout = setTimeout(() => {
      syncCache();
    }, 3000);

    // Atualiza a cópia assim que a conexão volta
    window.addEventListener('online', syncCache);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      window.removeEventListener('online', syncCache);
    };
  }, [syncCache]);

  return {
    syncStatus,
    lastSyncTime,
    syncCache,
    getProductsFromCache,
    getCategoriesFromCache,
    getCustomersFromCache,
  };
}
