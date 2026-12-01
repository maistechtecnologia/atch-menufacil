import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type { RootState } from '@/store';
import { env } from '@/config/env';
import { toCamelKeys, toSnakeKeys } from '@/lib/keyCase';
import { CACHE_POR_ENDPOINT, readCache } from '@/lib/offlineDb';
import { tokenAposRecusa } from '@/lib/sessao';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiUrl,
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as RootState;
    const { token, tenantSlug } = state.auth;

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    if (tenantSlug) {
      headers.set('X-Tenant-Slug', tenantSlug);
    }

    return headers;
  },
});

/** A API Java fala camelCase; as telas usam os nomes antigos em snake_case. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const request =
    typeof args === 'string'
      ? args
      : {
          ...args,
          body: args.body === undefined ? undefined : toCamelKeys(args.body),
          params: args.params === undefined ? undefined : toCamelKeys(args.params),
        };
  const tokenUsado = (api.getState() as RootState).auth.token;
  let result = await rawBaseQuery(request, api, extraOptions);

  // Token de acesso vencido: renova a sessão e repete a chamada uma vez.
  // As rotas /auth/* ficam de fora (login errado também responde 401).
  if (result.error?.status === 401 && tokenUsado && !isRotaDeAuth(args)) {
    const novo = await tokenAposRecusa(api, tokenUsado);
    if (novo) result = await rawBaseQuery(request, api, extraOptions);
  }

  if (result.error?.status === 'FETCH_ERROR') {
    const cached = await fromOfflineCache(args);
    if (cached) return { data: cached };
  }
  if (result.data !== undefined) result.data = toSnakeKeys(result.data);
  if (result.error && 'data' in result.error && result.error.data !== undefined) {
    result.error.data = toSnakeKeys(result.error.data);
  }
  return result;
};

function isRotaDeAuth(args: string | FetchArgs): boolean {
  const url = typeof args === 'string' ? args : args.url;
  return url.startsWith('/auth/');
}

/**
 * Sem conexão com a API, o cardápio e os clientes vêm da última cópia guardada
 * no aparelho (useOfflineCache), para o PDV abrir e vender mesmo offline.
 */
async function fromOfflineCache(args: string | FetchArgs): Promise<any[] | null> {
  const url = typeof args === 'string' ? args : args.url;
  const method = typeof args === 'string' ? 'GET' : (args.method ?? 'GET').toUpperCase();
  const table = CACHE_POR_ENDPOINT[url];
  if (method !== 'GET' || !table) return null;
  try {
    const rows = await readCache(table);
    return rows.length > 0 ? rows : null;
  } catch {
    return null; // sem banco local (fora do Tauri)
  }
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery,
  refetchOnFocus: true,
  refetchOnReconnect: true,
  tagTypes: [
    'Orders',
    'Products',
    'Categories',
    'Customers',
    'Tenant',
    'CashRegister',
    'Inventory',
    'Tables',
    'Dashboard',
    'DeliveryPersons',
    'ExtraGroups',
    'Coupons',
    'DeliveryZones',
    'Reservations',
    'FloorPlans',
    'Staff',
    'Roles',
    'Loyalty',
    'Units',
    'Analytics',
  ],
  endpoints: () => ({}),
});
