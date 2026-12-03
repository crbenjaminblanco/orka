import Constants from 'expo-constants';
import { fetch as streamFetch } from 'expo/fetch';
import { Platform } from 'react-native';

import type { Account, ChatTurn, PeriodResponse, SalaryInputs, SalaryResult } from './types';
import { getSnapshot, published, type Snapshot } from '@/lib/vault';
import { translate } from '@/i18n';

const API_PORT = 3001;

/**
 * URL de la API Express.
 * - EXPO_PUBLIC_API_URL manda si está definida.
 * - En web (desarrollo) usa el mismo origen; Metro hace de proxy hacia la API.
 * - En web (build) usa el mismo host del navegador en el puerto de la API.
 * - En un teléfono usa la IP de la Mac que sirve Metro (hostUri).
 */
function resolveApiBase() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    // En desarrollo Metro reenvía /api a la API (ver metro.config.js): mismo origen, sin CORS.
    if (__DEV__) return window.location.origin;
    return `${window.location.protocol}//${window.location.hostname}:${API_PORT}`;
  }
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:${API_PORT}`;
}

export const API_BASE = resolveApiBase();

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Sesión de Cognito (ver state/Auth.tsx). En local no hay token y la API no lo pide.
let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;
export function setAuthToken(token: string | null) {
  authToken = token;
}
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(translate('apiErr.localDown'), 0, 'network');
  }
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401 && payload?.code === 'unauthenticated') onUnauthorized?.();
  if (!response.ok) {
    throw new ApiError(payload?.error ?? `Error ${response.status}`, response.status, payload?.code);
  }
  return payload as T;
}

export type ChatStreamHandlers = {
  /** Un trozo nuevo del texto de Orka. */
  onDelta: (text: string) => void;
  /** Orka está consultando tus datos ("Revisando tus números…"). */
  onStatus?: (text: string) => void;
  signal?: AbortSignal;
};

/**
 * Chat en streaming: lee los eventos SSE de /api/v1/ai/chat/stream a medida que llegan
 * (expo/fetch entrega el cuerpo por partes en iOS, Android y web). Resuelve con la respuesta final.
 * Si la API está detrás de una Lambda sin streaming, los eventos llegan juntos y todo sigue igual.
 */
export async function chatStream(body: unknown, { onDelta, onStatus, signal }: ChatStreamHandlers): Promise<string> {
  let response: Awaited<ReturnType<typeof streamFetch>>;
  try {
    response = await streamFetch(`${API_BASE}/api/v1/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError(translate('apiErr.network'), 0, 'network');
  }
  if (!response.ok || !response.body) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
    if (response.status === 401 && payload?.code === 'unauthenticated') onUnauthorized?.();
    throw new ApiError(payload?.error ?? `Error ${response.status}`, response.status, payload?.code);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let final = '';
  let failure: ApiError | null = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut: number;
    while ((cut = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      const event = /^event: (.+)$/m.exec(block)?.[1];
      const raw = /^data: (.*)$/m.exec(block)?.[1];
      if (!event || raw == null) continue;
      const data = JSON.parse(raw) as { text?: string; reply?: string; error?: string; code?: string };
      if (event === 'delta' && data.text) onDelta(data.text);
      else if (event === 'status' && data.text) onStatus?.(data.text);
      else if (event === 'done') final = data.reply ?? '';
      else if (event === 'error') failure = new ApiError(data.error ?? 'Orka no pudo responder.', 502, data.code);
    }
  }
  if (failure) throw failure;
  return final;
}

export type MonthKey = { year: number; month: number };
export type RecordKind = 'expenses' | 'income' | 'loans' | 'accounts' | 'properties';

export function periodQuery({ year, month }: MonthKey) {
  const params = new URLSearchParams({
    granularity: 'month',
    year: String(year),
    month: String(month),
    day: '1',
    week: '1',
    weekYear: String(year),
    quarter: String(Math.ceil(month / 3)),
    includeSalary: 'true',
  });
  return params.toString();
}

function view(): Promise<Snapshot> {
  const snapshot = getSnapshot();
  if (!snapshot) return Promise.reject(new ApiError(translate('auth.needSignIn'), 401));
  return Promise.resolve(snapshot);
}

function sameSalary(left: SalaryInputs, right: SalaryInputs) {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    const a = left[key as keyof SalaryInputs];
    const b = right[key as keyof SalaryInputs];
    if (typeof a !== 'number' && typeof b !== 'number') continue;
    if (Number(a ?? 0) !== Number(b ?? 0)) return false;
  }
  return true;
}

export const api = {
  period: (key: MonthKey) => {
    if (!published) return request<PeriodResponse>(`/api/v1/finance/period?${periodQuery(key)}`);
    return view().then((snapshot) => {
      const hit = snapshot.periods[`${key.year}-${key.month}`];
      if (!hit) throw new ApiError(translate('apiErr.monthMissing'), 404);
      return hit;
    });
  },
  accounts: () => (published ? view().then((snapshot) => snapshot.accounts) : request<Account[]>('/api/v1/finance/accounts')),
  me: () => (published ? view().then((snapshot) => snapshot.me) : request<{ nombre?: string; foto?: string | null }>('/api/v1/me')),
  savePhoto: (foto: string | null) => {
    if (published) return Promise.reject(new ApiError(translate('auth.needSignIn'), 0));
    return request<{ nombre?: string; foto?: string | null }>('/api/v1/me/photo', { method: 'PUT', body: JSON.stringify({ foto }) });
  },
  salaryProfile: () => (published ? view().then((snapshot) => snapshot.salary) : request<SalaryInputs>('/api/v1/salary/profile')),
  saveSalaryProfile: (inputs: SalaryInputs) => {
    if (published) return Promise.reject(new ApiError(translate('apiErr.salaryPhone'), 0));
    return request<SalaryInputs>('/api/v1/salary/profile', { method: 'PUT', body: JSON.stringify(inputs) });
  },
  calculateSalary: (inputs: SalaryInputs) => {
    if (!published) return request<SalaryResult>('/api/v1/salary/calculate', { method: 'POST', body: JSON.stringify(inputs) });
    return view().then((saved) => {
      if (saved.salaryResult && sameSalary(inputs, saved.salary)) return saved.salaryResult;
      throw new ApiError(translate('apiErr.salaryShown'), 0);
    });
  },
  aiStatus: () => (published ? Promise.resolve({ configured: false }) : request<{ configured: boolean }>('/api/v1/ai/status')),
  chatStream: (message: string, history: ChatTurn[], key: MonthKey, handlers: ChatStreamHandlers) => {
    if (published) return Promise.reject(new ApiError(translate('apiErr.chatOff'), 0));
    return chatStream(
      { message, history: history.slice(-16), filter: { granularity: 'month', year: key.year, month: key.month }, locale: 'es' },
      handlers,
    );
  },
  chat: (message: string, history: ChatTurn[], key: MonthKey) => {
    if (published) return Promise.reject(new ApiError(translate('apiErr.chatOff'), 0));
    return request<{ reply: string }>('/api/v1/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        history: history.slice(-16),
        filter: { granularity: 'month', year: key.year, month: key.month },
        locale: 'es',
      }),
    });
  },
  createRecord: (kind: RecordKind, body: Record<string, unknown>) =>
    request(`/api/v1/finance/${kind}`, { method: 'POST', body: JSON.stringify(body) }),
  updateRecord: (kind: RecordKind, id: string, body: Record<string, unknown>) =>
    request(`/api/v1/finance/${kind}/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  /** Marca un cobro (el de `fecha`) como pagado o lo devuelve a pendiente. */
  setPaid: (kind: RecordKind, id: string, fecha: string, valor: boolean) =>
    request(`/api/v1/finance/${kind}/${id}`, { method: 'PUT', body: JSON.stringify({ pagado: { fecha: fecha.slice(0, 10), valor } }) }),
  deleteRecord: (kind: RecordKind, id: string) =>
    request(`/api/v1/finance/${kind}/${id}`, { method: 'DELETE' }),
};
