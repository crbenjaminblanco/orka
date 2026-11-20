import type { Currency } from '@/api/types';

const SYMBOL: Record<Currency, string> = { CRC: '₡', USD: '$' };

const grouped = (digits: number) =>
  new Intl.NumberFormat('es-CR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const whole = grouped(0);
const cents = grouped(2);
const oneDecimal = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2 });

/**
 * Monto completo. Colones sin céntimos (nadie piensa en céntimos de colón);
 * dólares con céntimos solo cuando los hay.
 */
export function formatMoney(amount: number, currency: Currency = 'CRC') {
  const value = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  const body =
    currency === 'USD' && !Number.isInteger(Math.round(value * 100) / 100)
      ? cents.format(value)
      : whole.format(Math.round(value));
  return `${sign}${SYMBOL[currency]}${body}`;
}

/** Espacio que no se parte: "₡1,93 M" nunca queda en dos líneas. */
const NBSP = ' ';

/** Monto corto para totales y gráficos: ₡2,56 M · ₡286 mil · $1350. */
export function formatCompact(amount: number, currency: Currency = 'CRC') {
  const value = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  const symbol = SYMBOL[currency];
  if (value >= 1_000_000) return `${sign}${symbol}${twoDecimals.format(value / 1_000_000)}${NBSP}M`;
  if (currency === 'CRC' && value >= 10_000) return `${sign}${symbol}${oneDecimal.format(value / 1_000)}${NBSP}mil`;
  return formatMoney(amount, currency);
}

/** Tipo de cambio con céntimos: ₡446,48. */
export function formatRate(rate: number) {
  return `₡${cents.format(rate)}`;
}

/** "1 pago" / "3 pagos". */
export function plural(count: number, one: string, many: string) {
  return `${count}${NBSP}${count === 1 ? one : many}`;
}

export function formatPercent(value: number, digits = 0) {
  return `${new Intl.NumberFormat('es-CR', { maximumFractionDigits: digits }).format(value)}%`;
}

/** Monto en colones de un movimiento (el API trae monto_crc en gastos e ingresos). */
export function toCrc(amount: number, currency: Currency, rate?: number, preset?: number) {
  if (typeof preset === 'number') return preset;
  if (currency === 'USD') return amount * (rate ?? 0);
  return amount;
}
