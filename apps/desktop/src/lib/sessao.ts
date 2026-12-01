import { env } from '@/config/env';
import { logout, tokensRenovados } from '@/store/slices/authSlice';

/**
 * Renovação da sessão. O token de acesso da API Java vale 15 min; o refresh token
 * vale 7 dias e troca a cada uso (o antigo passa a dar 401). Por isso só uma
 * renovação pode estar em andamento: chamadas que recebem 401 ao mesmo tempo
 * esperam a mesma.
 *
 * Não importa o store, para poder ser usado pela camada de API sem import circular.
 */

interface AuthTokens {
  token: string | null;
  refreshToken: string | null;
  tenantSlug?: string | null;
}

export interface SessaoStore {
  dispatch: (action: any) => unknown;
  getState: () => unknown;
}

function auth(store: SessaoStore): AuthTokens {
  return (store.getState() as { auth: AuthTokens }).auth;
}

/** Sem resposta da API: a sessão continua e a chamada original devolve o erro dela. */
export class SemConexaoError extends Error {}

let emAndamento: Promise<string | null> | null = null;

/**
 * Pede um token novo. Devolve o token, ou null quando a sessão acabou (refresh
 * vencido ou já usado): nesse caso faz o logout e o app volta para o login.
 * Lança SemConexaoError se a API não respondeu.
 */
export function renovarSessao(store: SessaoStore): Promise<string | null> {
  if (!emAndamento) {
    emAndamento = renovar(store).finally(() => {
      emAndamento = null;
    });
  }
  return emAndamento;
}

async function renovar(store: SessaoStore): Promise<string | null> {
  const { refreshToken } = auth(store);
  if (!refreshToken) {
    store.dispatch(logout());
    return null;
  }

  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch (err) {
    throw new SemConexaoError(String(err));
  }

  if (res.status === 401 || res.status === 403) {
    store.dispatch(logout());
    return null;
  }
  if (!res.ok) {
    throw new SemConexaoError(`HTTP ${res.status}`);
  }

  const body = (await res.json()) as { accessToken?: string; refreshToken?: string };
  if (!body.accessToken || !body.refreshToken) {
    throw new SemConexaoError('Resposta de /auth/refresh sem tokens');
  }
  store.dispatch(tokensRenovados({ token: body.accessToken, refreshToken: body.refreshToken }));
  return body.accessToken;
}

/**
 * Token que deve ser usado depois de um 401 recebido com `tokenUsado`: se outra
 * chamada já renovou, usa o atual; senão renova. null = não há como repetir.
 */
export async function tokenAposRecusa(store: SessaoStore, tokenUsado: string | null): Promise<string | null> {
  const atual = auth(store).token;
  if (atual && atual !== tokenUsado) return atual;
  try {
    return await renovarSessao(store);
  } catch {
    return null; // sem conexão: a chamada devolve o próprio 401
  }
}

/**
 * fetch na API com o token e a loja atuais, renovando a sessão uma vez se vier 401.
 * Erro de rede sobe como no fetch, para o modo offline tratar.
 */
export async function fetchComSessao(store: SessaoStore, path: string, init: RequestInit = {}): Promise<Response> {
  const enviar = (token: string | null) => {
    const headers = new Headers(init.headers);
    const { tenantSlug } = auth(store);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (tenantSlug) headers.set('X-Tenant-Slug', tenantSlug);
    return fetch(`${env.apiUrl}${path}`, { ...init, headers });
  };

  const tokenUsado = auth(store).token;
  const res = await enviar(tokenUsado);
  if (res.status !== 401 || !tokenUsado) return res;

  const novo = await tokenAposRecusa(store, tokenUsado);
  return novo ? enviar(novo) : res;
}

/** Segundos até o token vencer (campo exp do JWT); null se não der para ler. */
export function segundosAteVencer(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    return typeof json.exp === 'number' ? json.exp - Date.now() / 1000 : null;
  } catch {
    return null;
  }
}
