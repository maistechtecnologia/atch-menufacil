import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { env } from '../config/env';
import { toCamelKeys, toSnakeKeys } from '../lib/keyCase';

const api = axios.create({
  baseURL: env.apiUrl,
});

api.interceptors.request.use((config) => {
  const { accessToken, tenantSlug } = useAuthStore.getState();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  if (tenantSlug) {
    config.headers['X-Tenant-Slug'] = tenantSlug;
  }
  // A API Java espera camelCase. No retry depois do refresh, `data` já vem
  // serializado (string) e passa intacto.
  if (config.data !== undefined) config.data = toCamelKeys(config.data);
  if (config.params !== undefined) config.params = toCamelKeys(config.params);
  return config;
});

let isRefreshing = false;
let refreshPromise: Promise<any> | null = null;

api.interceptors.response.use(
  (response) => {
    response.data = toSnakeKeys(response.data);
    return response;
  },
  async (error) => {
    if (error.response?.data !== undefined) {
      error.response.data = toSnakeKeys(error.response.data);
    }
    if (error.response?.status === 401) {
      const { refreshToken, logout, login } = useAuthStore.getState();

      if (!refreshToken) {
        logout();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        if (!isRefreshing) {
          isRefreshing = true;
          refreshPromise = api.post('/auth/refresh', { refresh_token: refreshToken });
        }

        const res = await refreshPromise!;
        isRefreshing = false;
        refreshPromise = null;

        const state = useAuthStore.getState();
        login({
          user: state.user!,
          access_token: res.data.access_token,
          refresh_token: res.data.refresh_token,
          tenant_slug: state.tenantSlug!,
          modules: state.modules,
          permissions: state.permissions,
          plan: state.plan,
        });

        error.config.headers.Authorization = `Bearer ${res.data.access_token}`;
        return api(error.config);
      } catch {
        isRefreshing = false;
        refreshPromise = null;
        logout();
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

export default api;
