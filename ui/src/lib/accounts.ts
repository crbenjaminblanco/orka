import { translate } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
import type { Account } from '@/api/types';

/**
 * Banco o tarjeta de un movimiento: "Cashback Colones" y "Cashback USD" son la misma tarjeta,
 * "Cash Colones" y "Cash USD" son efectivo.
 */
export function bankOf(cuenta?: string) {
  const base = (cuenta ?? '').replace(/\s+(colones|usd|d[oó]lares)$/i, '').trim();
  return base || NO_ACCOUNT;
}

/** Clave de los movimientos sin cuenta (se muestra traducida con bankLabel). */
const NO_ACCOUNT = 'Sin cuenta';

/** Clave de la vista "todas las cuentas" en Cuentas. */
export const ALL_BANKS = '__all';

export function bankLabel(bank: string) {
  if (bank === ALL_BANKS) return translate('account.all');
  if (bank === NO_ACCOUNT) return translate('account.none');
  return bank === 'Cash' ? translate('account.cash') : bank;
}

const TYPE_LABEL: Record<string, MessageKey> = {
  credito: 'account.credit',
  debito: 'account.debit',
  efectivo: 'account.cash',
};

export function accountSummary(account?: Account) {
  if (!account) return '';
  const type = TYPE_LABEL[account.tipo] ? translate(TYPE_LABEL[account.tipo]) : account.tipo;
  if (account.tipo === 'credito' && account.fecha_pago) {
    return translate('account.creditSummary', { type, cut: account.fecha_corte ?? '', pay: account.fecha_pago });
  }
  return type;
}

export type Issuer = { name: string; mark: string; color: string; accent: string; deep: string };

/**
 * Banco emisor y sus colores de marca, tomados de los logos y sitios oficiales (nov 2026):
 * - Banco Nacional: azul #133D8D y verde #B0BC22 (logo.svg de bncr.fi.cr), celeste #099DD9 del sitio.
 * - BAC Credomatic: rojo #E4002B (bac_logo.svg de baccredomatic.com). Cashback y Millas son tarjetas BAC.
 * - Promerica: verde #00693C y verde lima #69BE28 (promerica.fi.cr).
 */
const ISSUERS: Record<string, Issuer> = {
  'Banco Nacional': { name: 'Banco Nacional', mark: 'BN', color: '#133D8D', accent: '#B0BC22', deep: '#071B3B' },
  BAC: { name: 'BAC Credomatic', mark: 'BAC', color: '#E4002B', accent: '#FF5A6E', deep: '#6B0014' },
  Promerica: { name: 'Promerica', mark: 'P', color: '#00693C', accent: '#69BE28', deep: '#00301B' },
  Cash: { name: 'Efectivo', mark: '₡', color: '#2E5A7A', accent: '#8FCFDD', deep: '#0B2240' },
  [ALL_BANKS]: { name: 'Todas', mark: 'O', color: '#1F3B45', accent: '#B3A27A', deep: '#4F6F78' },
};

/** Tarjetas que emite cada banco: Cashback y Millas son de BAC. */
const CARD_ISSUER: Record<string, string> = { Cashback: 'BAC', Millas: 'BAC' };

export function issuerOf(bank: string): Issuer {
  const issuer = ISSUERS[CARD_ISSUER[bank] ?? bank];
  // Efectivo y "todas" se nombran en el idioma de la app.
  if (issuer && (bank === 'Cash' || bank === ALL_BANKS)) return { ...issuer, name: translate(bank === 'Cash' ? 'account.cash' : 'account.allShort') };
  return ISSUERS[CARD_ISSUER[bank] ?? bank] ?? { name: bank, mark: bank.slice(0, 2).toUpperCase(), color: '#3D6585', accent: '#A9C6D8', deep: '#0B2240' };
}

export function bankColor(bank: string) {
  return issuerOf(bank).color;
}

/** Marca del banco emisor en el monograma: BN, BAC, P. */
export function bankInitials(bank: string) {
  return issuerOf(bank).mark;
}

