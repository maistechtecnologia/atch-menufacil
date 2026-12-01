import Database from '@tauri-apps/plugin-sql';

/**
 * Banco local (SQLite do Tauri) do modo offline: cópia do cardápio e dos clientes
 * e a fila de pedidos feitos sem conexão. Não importa o store, para poder ser usado
 * pela camada de API sem import circular.
 */

export type CacheTable = 'products_cache' | 'categories_cache' | 'customers_cache';

let dbPromise: Promise<Database> | null = null;

async function openDb(): Promise<Database> {
  const db = await Database.load('sqlite:menufacil_cache.db');
  for (const table of ['products_cache', 'categories_cache', 'customers_cache']) {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS ${table} (
        id TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `);
  }
  await db.execute(`
    CREATE TABLE IF NOT EXISTS sync_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS offline_orders (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      retry_count INTEGER DEFAULT 0,
      last_error TEXT
    )
  `);
  return db;
}

export function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = openDb().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

/** Linhas guardadas da tabela, já nos nomes em snake_case que as telas usam. */
export async function readCache(table: CacheTable): Promise<any[]> {
  const db = await getDb();
  const rows = await db.select<{ data: string }[]>(`SELECT data FROM ${table}`);
  return rows.map((r) => JSON.parse(r.data));
}

/** Endpoints de leitura que podem ser respondidos pelo cache quando a API não responde. */
export const CACHE_POR_ENDPOINT: Record<string, CacheTable> = {
  '/products/all': 'products_cache',
  '/categories/all': 'categories_cache',
  '/customers': 'customers_cache',
};

/** Avisa as telas que a fila de pedidos offline mudou. */
export const EVENTO_FILA_OFFLINE = 'menufacil:offline-orders-changed';
