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
  const result = await rawBaseQuery(request, api, extraOptions);
  if (result.data !== undefined) result.data = toSnakeKeys(result.data);
  if (result.error && 'data' in result.error && result.error.data !== undefined) {
    result.error.data = toSnakeKeys(result.error.data);
  }
  return result;
};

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
