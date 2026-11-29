import type { MonthKey } from '@/api/client';
import type { PeriodResponse } from '@/api/types';
import { parseDay, shiftMonth } from './dates';
import { personalBudget, rowsOf, SAVINGS_TARGET, type LoanRow } from './finance';

/** Meta sana de cuotas sobre el salario neto. */
export const DEBT_LOAD_TARGET = 20;

const active = (l: LoanRow) =>
  !l.propiedad && !l.cancelado && (l.saldo_pendiente ?? 0) > 0.01 && !(l.cuotas_totales && l.cuota_numero === l.cuotas_totales);

/** Qué parte del salario se va en cuotas de préstamos personales. */
export function debtLoad(period: PeriodResponse) {
  const budget = personalBudget(period);
  const pct = budget.income > 0 ? (budget.debt / budget.income) * 100 : 0;
  return { pct, target: DEBT_LOAD_TARGET, healthy: pct <= DEBT_LOAD_TARGET };
}

/**
 * Mes en que termina el último préstamo personal activo (sin hipotecas ni deudas de propiedades).
 * Usa la fecha de fin que calcula el API; si falta, las cuotas que quedan desde `month`.
 */
export function debtFreeMonth(period: PeriodResponse, month: MonthKey) {
  const loans = (rowsOf(period).loans as LoanRow[]).filter(active);
  if (!loans.length) return { month: null, loans: 0 };
  let last = month;
  for (const l of loans) {
    const d = parseDay(l.fecha_fin);
    let end: MonthKey | null = d ? { year: d.getFullYear(), month: d.getMonth() + 1 } : null;
    if (!end && l.cuotas_totales && l.cuota_numero) end = shiftMonth(month, Math.max(0, l.cuotas_totales - l.cuota_numero));
    if (end && end.year * 12 + end.month > last.year * 12 + last.month) last = end;
  }
  return { month: last, loans: loans.length };
}

export const monthsBetween = (a: MonthKey, b: MonthKey) => b.year * 12 + b.month - (a.year * 12 + a.month);

export { SAVINGS_TARGET };
