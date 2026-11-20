import type { Account } from '@/api/types';

/**
 * Banco o tarjeta de un movimiento: "Cashback Colones" y "Cashback USD" son la misma tarjeta,
 * "Cash Colones" y "Cash USD" son efectivo.
 */
export function bankOf(cuenta?: string) {
  const base = (cuenta ?? '').replace(/\s+(colones|usd|d[oó]lares)$/i, '').trim();
  return base || 'Sin cuenta';
}

/** Clave de la vista "todas las cuentas" en Cuentas. */
export const ALL_BANKS = '__all';

export function bankLabel(bank: string) {
  if (bank === ALL_BANKS) return 'Todas tus cuentas';
  return bank === 'Cash' ? 'Efectivo' : bank;
}

const TYPE_LABEL: Record<string, string> = {
  credito: 'Tarjeta de crédito',
  debito: 'Cuenta bancaria',
  efectivo: 'Efectivo',
};

export function accountSummary(account?: Account) {
  if (!account) return '';
  const type = TYPE_LABEL[account.tipo] ?? account.tipo;
  if (account.tipo === 'credito' && account.fecha_pago) {
    return `${type}, corte el ${account.fecha_corte} y pago el ${account.fecha_pago}`;
  }
  return type;
}

/** Color de identidad de cada banco para su monograma (ayuda a reconocerlo de un vistazo). */
const BANK_COLORS: Record<string, string> = {
  Cashback: '#0E8C7E',
  Promerica: '#2E8B3E',
  Millas: '#3B5BDB',
  'Banco Nacional': '#1D4E89',
  BAC: '#C92A2A',
  Cash: '#5C6B7A',
  [ALL_BANKS]: '#0E1116',
};

export function bankColor(bank: string) {
  return BANK_COLORS[bank] ?? '#5C6B7A';
}

export function bankInitials(bank: string) {
  const label = bankLabel(bank);
  const words = label.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : label.slice(0, 2)).toUpperCase();
}
