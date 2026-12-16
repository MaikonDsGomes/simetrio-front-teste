import { apiBaseUrl } from './apiConfig';

interface Tokens { access_token: string; refresh_token: string; expires_at: string }
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

let tokens: Tokens | null = null;
let refreshPromise: Promise<void> | null = null;
let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (handler: () => void) => { onSessionExpired = handler; };
export const clearSession = () => { tokens = null; };
const base = `${apiBaseUrl.replace(/\/$/, '')}/api/v1`;

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.ok) return response.status === 204 ? undefined as T : response.json() as Promise<T>;
  let detail = `Erro HTTP ${response.status}`;
  try {
    const body = await response.json();
    if (typeof body.detail === 'string') detail = body.detail;
    else if (Array.isArray(body.detail)) detail = body.detail.map((entry: { msg?: string }) => entry.msg).join('; ');
  } catch { /* Response may not be JSON. */ }
  throw new ApiError(response.status, detail);
}

async function refresh(): Promise<void> {
  if (!tokens) throw new ApiError(401, 'Sessão expirada');
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${base}/auth/refresh`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: tokens?.refresh_token }),
      });
      tokens = await parseResponse<Tokens>(response);
    })().finally(() => { refreshPromise = null; });
  }
  await refreshPromise;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!tokens) throw new ApiError(401, 'Entre para continuar');
  const send = () => fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers, Authorization: `Bearer ${tokens?.access_token}` },
  });
  try {
    let response = await send();
    if (response.status === 401) { await refresh(); response = await send(); }
    return await parseResponse<T>(response);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) { clearSession(); onSessionExpired?.(); }
    throw error;
  }
}

export async function login(email: string, password: string): Promise<void> {
  const response = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  });
  tokens = await parseResponse<Tokens>(response);
}
export async function register(email: string, password: string): Promise<void> {
  const response = await fetch(`${base}/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  });
  tokens = await parseResponse<Tokens>(response);
}
export async function logout(): Promise<void> {
  try {
    if (!tokens) return;
    const send = () => fetch(`${base}/auth/logout`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens?.access_token}` },
      body: JSON.stringify({ refresh_token: tokens?.refresh_token }),
    });
    let response = await send();
    if (response.status === 401) { await refresh(); response = await send(); }
    await parseResponse<void>(response);
  } finally { clearSession(); }
}
