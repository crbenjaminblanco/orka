import { useSyncExternalStore } from 'react';

import bundle from '@/api/snapshot.json';
import type { Account, PeriodResponse, SalaryInputs, SalaryResult } from '@/api/types';

export type Snapshot = {
  me: { nombre?: string };
  accounts: Account[];
  salary: SalaryInputs;
  salaryResult: SalaryResult | null;
  periods: Record<string, PeriodResponse>;
};

type LockedBundle = {
  locked: true;
  iter: number;
  salt: string;
  iv: string;
  data: string;
};

export const published = process.env.EXPO_PUBLIC_STATIC === '1';

const locked = bundle as LockedBundle;
const STORAGE_KEY = 'orka.pageKey';

let current: Snapshot | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getSnapshot() {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function bytes(value: string) {
  const bin = atob(value);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Abre la vista cifrada. La clave no está en el código: si no es la correcta, no hay datos. */
export async function unlock(passphrase: string) {
  if (!locked.data || !passphrase) return false;
  try {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: bytes(locked.salt), iterations: locked.iter, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt'],
    );
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(locked.iv) }, key, bytes(locked.data));
    current = JSON.parse(new TextDecoder().decode(plain)) as Snapshot;
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, passphrase);
    emit();
    return true;
  } catch {
    current = null;
    return false;
  }
}

export async function unlockStored() {
  if (typeof localStorage === 'undefined') return false;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return false;
  const ok = await unlock(saved);
  if (!ok) localStorage.removeItem(STORAGE_KEY);
  return ok;
}

export function vaultReady() {
  return locked.data.length > 0;
}

export function useLocked() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  if (!published) return false;
  return snapshot == null;
}
