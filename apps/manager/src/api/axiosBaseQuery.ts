import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query';
import type { RootState } from '../store';
import { logout, setTokens } from '../store/slices/authSlice';
import { env } from '../config/env';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiUrl,
  prepareHeaders: (headers, { getState }) => {
    const { accessToken } = (getState() as RootState).auth;
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
    return headers;
  },
});

let refreshPromise: Promise<any> | null = null;

function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function snakeToCamel(str: string): string {
  return str.replace(/([-_][a-z])/g, (group) =>
    group.toUpperCase().replace('-', '').replace('_', '')
  );
}

function convertKeys(obj: any, converter: (s: string) => string): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => convertKeys(item, converter));
  }
  if (typeof obj === 'object' && !(obj instanceof Date) && !(obj instanceof File)) {
    const newObj: any = {};
    for (const key of Object.keys(obj)) {
      const convertedKey = converter(key);
      newObj[convertedKey] = convertKeys(obj[key], converter);
    }
    return newObj;
  }
  return obj;
}

export const baseQuery: BaseQueryFn<
  string | (FetchArgs & { data?: unknown }),
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  // Normalize: the existing codebase uses `data` instead of `body`
  let fetchArgs: string | FetchArgs;
  if (typeof args === 'string') {
    fetchArgs = args;
  } else {
    const { data, ...rest } = args as FetchArgs & { data?: unknown };
    fetchArgs = { ...rest, body: data ?? (rest as FetchArgs).body };
  }

  // Converter requisição de snake_case para camelCase para a API Java
  if (typeof fetchArgs !== 'string') {
    if (fetchArgs.body) {
      fetchArgs.body = convertKeys(fetchArgs.body, snakeToCamel);
    }
    if (fetchArgs.params) {
      fetchArgs.params = convertKeys(fetchArgs.params, snakeToCamel);
    }
  }

  let result = await rawBaseQuery(fetchArgs, api, extraOptions);

  // Converter resposta de camelCase para snake_case para o Frontend
  if (result.data) {
    result.data = convertKeys(result.data, camelToSnake);
  }
  if (result.error && result.error.data) {
    result.error.data = convertKeys(result.error.data, camelToSnake);
  }

  // Handle network/connection errors
  if (result.error && result.error.status === 'FETCH_ERROR') {
    window.dispatchEvent(new CustomEvent('api-error', {
      detail: { type: 'network', message: 'Não foi possível conectar ao servidor. Verifique sua conexão.' },
    }));
  } else if (result.error && result.error.status === 'TIMEOUT_ERROR') {
    window.dispatchEvent(new CustomEvent('api-error', {
      detail: { type: 'timeout', message: 'O servidor demorou para responder. Tente novamente.' },
    }));
  } else if (result.error && typeof result.error.status === 'number' && result.error.status >= 500) {
    const msg = (result.error.data as any)?.message || 'Erro interno do servidor. Tente novamente.';
    window.dispatchEvent(new CustomEvent('api-error', {
      detail: { type: 'server', message: msg },
    }));
  }

  if (result.error && result.error.status === 401) {
    const { refreshToken } = (api.getState() as RootState).auth;

    if (refreshToken) {
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshResult = await rawBaseQuery(
              {
                url: '/auth/refresh',
                method: 'POST',
                body: { refresh_token: refreshToken, refreshToken: refreshToken },
              },
              api,
              extraOptions,
            );

            if (refreshResult.error) {
              throw refreshResult.error;
            }

            // Converter a resposta do refresh token de camelCase para snake_case
            let refreshData = refreshResult.data;
            if (refreshData) {
              refreshData = convertKeys(refreshData, camelToSnake);
            }

            return refreshData;
          })().finally(() => {
            refreshPromise = null;
          });
        }

        const tokens = (await refreshPromise) as {
          access_token: string;
          refresh_token: string;
        };

        api.dispatch(
          setTokens({
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token,
          }),
        );

        // Retry original request with new token
        result = await rawBaseQuery(fetchArgs, api, extraOptions);
      } catch {
        refreshPromise = null;
        api.dispatch(logout());
        window.location.href = '/login';
        return { error: { status: 401, data: 'Session expired' } as FetchBaseQueryError };
      }
    } else {
      api.dispatch(logout());
      window.location.href = '/login';
    }
  }

  return result;
};
