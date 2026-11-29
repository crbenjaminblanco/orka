import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { Account, ChatTurn, PeriodResponse, SalaryInputs, SalaryResult } from './types';
import { getSnapshot, published, type Snapshot } from '@/lib/vault';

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError('No se pudo conectar con la API. ¿Está corriendo el backend?', 0, 'network');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload?.error ?? `Error ${response.status}`, response.status, payload?.code);
  }
  return payload as T;
}

export type MonthKey = { year: number; month: number };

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
  if (!snapshot) return Promise.reject(new ApiError('Abre la vista con tu clave.', 401));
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
      if (!hit) throw new ApiError('Ese mes no está en esta vista.', 404);
      return hit;
    });
  },
  accounts: () => (published ? view().then((snapshot) => snapshot.accounts) : request<Account[]>('/api/v1/finance/accounts')),
  me: () => (published ? view().then((snapshot) => snapshot.me) : request<{ nombre?: string }>('/api/v1/me')),
  salaryProfile: () => (published ? view().then((snapshot) => snapshot.salary) : request<SalaryInputs>('/api/v1/salary/profile')),
  saveSalaryProfile: (inputs: SalaryInputs) => {
    if (published) return Promise.reject(new ApiError('En el teléfono el salario no se guarda. Cámbialo desde la computadora.', 0));
    return request<SalaryInputs>('/api/v1/salary/profile', { method: 'PUT', body: JSON.stringify(inputs) });
  },
  calculateSalary: (inputs: SalaryInputs) => {
    if (!published) return request<SalaryResult>('/api/v1/salary/calculate', { method: 'POST', body: JSON.stringify(inputs) });
    return view().then((saved) => {
      if (saved.salaryResult && sameSalary(inputs, saved.salary)) return saved.salaryResult;
      throw new ApiError('En el teléfono se muestra el salario que ya guardaste.', 0);
    });
  },
  aiStatus: () => (published ? Promise.resolve({ configured: false }) : request<{ configured: boolean }>('/api/v1/ai/status')),
  chat: (message: string, history: ChatTurn[], key: MonthKey) => {
    if (published) return Promise.reject(new ApiError('El chat no está en esta vista.', 0));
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
};
