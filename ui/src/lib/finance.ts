import type { Loan, Movement, MovementKind, PeriodResponse, Priority } from '@/api/types';
import { categoryMeta } from './categories';
import { dayKey, parseDay, startOfToday } from './dates';
import { toCrc } from './format';
import { bankLabel, bankOf } from './accounts';

export type Row = Movement & { kind: MovementKind; index: number; crc: number };

export const SAVINGS_TARGET = 20;

function withCrc(list: Movement[], kind: MovementKind, rate?: number): Row[] {
  return list.map((item, index) => ({
    ...item,
    kind,
    index,
    crc: toCrc(item.monto, item.tipo_moneda, rate, item.monto_crc),
  }));
}

export function rowsOf(period: PeriodResponse) {
  const rate = period.fx?.venta;
  return {
    expenses: withCrc(period.expenses, 'expense', rate),
    income: withCrc(period.income, 'income', rate),
    loans: withCrc(period.loans, 'loan', rate) as (Row & Loan)[],
  };
}

export function movementTitle(item: Movement) {
  const nota = item.nota?.split('·')[0]?.trim();
  if (nota) return nota;
  if (item.label) return item.label;
  return categoryMeta(item.categoria).label;
}

export function movementSubtitle(item: Movement) {
  const parts = [categoryMeta(item.categoria).label];
  if (item.label && item.label !== movementTitle(item)) parts.push(item.label);
  parts.push(item.cuenta);
  return parts.join(' · ');
}

export type Status = 'deficit' | 'thin' | 'ok' | 'great';

export function budgetOf(period: PeriodResponse) {
  const { income, expense, loan } = period.balanceCombinedCrc.breakdown;
  const free = income - expense - loan;
  const rate = income > 0 ? (free / income) * 100 : 0;
  const status: Status = free < 0 ? 'deficit' : rate < 10 ? 'thin' : rate < SAVINGS_TARGET ? 'ok' : 'great';
  return { income, expense, loan, free, rate, status };
}

export const STATUS_COPY: Record<Status, { label: string; coach: string }> = {
  deficit: {
    label: 'En rojo',
    coach: 'Este mes sale más de lo que entra. Revisa los gustos y las cuotas que puedes mover.',
  },
  thin: {
    label: 'Justo',
    coach: 'Te queda poco margen. Un gasto imprevisto te pondría en rojo.',
  },
  ok: {
    label: 'Bien',
    coach: 'Vas con sobrante, pero debajo de la meta del 20%.',
  },
  great: {
    label: 'Excelente',
    coach: 'Llegas a la meta del 20%. Buen mes.',
  },
};

export type Slice = { key: string; label: string; value: number; count: number };

export function groupBy(rows: Row[], keyOf: (row: Row) => string, labelOf: (key: string) => string) {
  const map = new Map<string, Slice>();
  for (const row of rows) {
    const key = keyOf(row);
    const slice = map.get(key) ?? { key, label: labelOf(key), value: 0, count: 0 };
    slice.value += row.crc;
    slice.count += 1;
    map.set(key, slice);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function byCategory(rows: Row[]) {
  return groupBy(rows, (r) => r.categoria || 'Otros', (k) => categoryMeta(k).label);
}

export function byPriority(rows: Row[]) {
  return groupBy(
    rows,
    (r) => r.prioridad ?? 'other',
    (k) => ({ must: 'Imprescindible', need: 'Necesario', want: 'Gusto' })[k as Priority] ?? 'Sin prioridad',
  );
}

export function byAccount(rows: Row[]) {
  return groupBy(rows, (r) => bankOf(r.cuenta), (k) => bankLabel(k));
}

export function byGroup(rows: Row[]) {
  return groupBy(rows, (r) => r.label || 'Personal', (k) => k);
}

export function sortByDate(rows: Row[]) {
  return [...rows].sort((a, b) => dayKey(a.fecha_pago).localeCompare(dayKey(b.fecha_pago)));
}

export function groupByDay(rows: Row[]) {
  const sections = new Map<string, Row[]>();
  for (const row of sortByDate(rows)) {
    const key = dayKey(row.fecha_pago);
    sections.set(key, [...(sections.get(key) ?? []), row]);
  }
  return [...sections.entries()].map(([day, data]) => ({
    day,
    data,
    total: data.reduce((sum, r) => sum + r.crc, 0),
  }));
}

/** Pagos (gastos y cuotas) que vencen de hoy en adelante. */
export function upcoming(rows: Row[]) {
  const today = startOfToday().getTime();
  return sortByDate(rows).filter((row) => {
    const date = parseDay(row.fecha_pago);
    return date ? date.getTime() >= today : false;
  });
}

export function sum(rows: Row[]) {
  return rows.reduce((total, row) => total + row.crc, 0);
}

// ——— Organización con criterio de asesor ———

/** Movimiento de una propiedad de inversión (alquiler, hipoteca, condominio…). */
export const isProperty = (row: Row) => !!row.propiedad;

/** La fecha de pago ya pasó: ese cobro o ingreso ya ocurrió. */
export function isSettled(row: Row) {
  const date = parseDay(row.fecha_pago);
  return date ? date.getTime() < startOfToday().getTime() : false;
}

export type PropertyPnl = {
  id: string;
  name: string;
  income: Row[];
  costs: Row[];
  loans: (Row & Loan)[];
  incomeTotal: number;
  costTotal: number;
  net: number;
};

/** Resultado del mes de cada propiedad: lo que deja el alquiler menos lo que cuesta tenerla. */
export function propertiesOf(period: PeriodResponse): PropertyPnl[] {
  const rows = rowsOf(period);
  return (period.propiedades ?? []).map((p) => {
    const income = rows.income.filter((r) => r.propiedad === p.id);
    const costs = rows.expenses.filter((r) => r.propiedad === p.id);
    const loans = rows.loans.filter((r) => r.propiedad === p.id);
    const incomeTotal = sum(income);
    const costTotal = sum(costs) + sum(loans);
    return { id: p.id, name: p.nombre, income, costs, loans, incomeTotal, costTotal, net: incomeTotal - costTotal };
  });
}

/**
 * Presupuesto personal (sin las propiedades). Lo que una propiedad no cubre sola
 * sale de tu bolsillo y aparece como "aporte a propiedades".
 */
export function personalBudget(period: PeriodResponse) {
  const rows = rowsOf(period);
  const income = sum(rows.income.filter((r) => !isProperty(r)));
  const expenses = rows.expenses.filter((r) => !isProperty(r));
  const loans = rows.loans.filter((r) => !isProperty(r));
  const needs = sum(expenses.filter((r) => r.prioridad !== 'want'));
  const wants = sum(expenses.filter((r) => r.prioridad === 'want'));
  const debt = sum(loans);
  const propertyNet = propertiesOf(period).reduce((s, p) => s + p.net, 0);
  const free = income - needs - wants - debt + propertyNet;
  return { income, needs, wants, debt, propertyNet, free, expenses, loans };
}

/** Meta clásica para ordenar un salario: 50% necesidades, 30% gustos, 20% ahorro (y deudas). */
export const RULE = { needs: 50, wants: 30, save: 20 } as const;

/** Deudas de consumo ordenadas por tasa: pagar primero la más cara ahorra más intereses. */
export function debtAvalanche(loans: (Row & Loan)[], rate?: number) {
  return loans
    .filter((l) => !l.propiedad && !l.cancelado && (l.saldo_pendiente ?? 0) > 0.01 && (l.porcentaje_interes_anual ?? 0) > 0)
    .map((l) => ({
      loan: l,
      rate: l.porcentaje_interes_anual ?? 0,
      balance: toCrc(l.saldo_pendiente ?? 0, l.tipo_moneda, rate),
      interest: toCrc(l.interes_cuota ?? 0, l.tipo_moneda, rate),
    }))
    .sort((a, b) => b.rate - a.rate || b.balance - a.balance);
}

export type BankGroup<T extends Row = Row> = { bank: string; rows: T[]; total: number };

/** Agrupa por banco o tarjeta y ordena por monto (grupos y filas, de mayor a menor). */
export function byBank<T extends Row>(rows: T[]): BankGroup<T>[] {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const bank = bankOf(row.cuenta);
    map.set(bank, [...(map.get(bank) ?? []), row]);
  }
  return [...map.entries()]
    .map(([bank, list]) => ({ bank, rows: [...list].sort((a, b) => b.crc - a.crc), total: sum(list) }))
    .sort((a, b) => b.total - a.total);
}

/** Préstamos que ya existen pero cobran su primera cuota el mes siguiente. */
export function startingNext(period: PeriodResponse, next?: PeriodResponse) {
  if (!next) return [];
  const here = new Set(period.loans.map((l) => l._originalIndex));
  return (rowsOf(next).loans as (Row & Loan)[]).filter(
    (l) => !here.has(l._originalIndex) && !l.cancelado && !(l.cuota_numero ?? 0),
  );
}

export type LoanRow = Row & Loan;

// ——— Suscripciones y gastos hormiga ———

const SUBSCRIPTION_CATEGORIES = new Set(['Software, apps, games', 'TV, Streaming', 'Books, audio, subscriptions']);

/** Pagos chicos que se repiten: no duelen uno por uno, pero suman. Umbral en colones al mes. */
export const ANT_LIMIT = 20_000;

/** Cuántas veces cae al año. Un plan de pocas cuotas no se estira a doce meses. */
export function timesPerYear(row: Pick<Movement, 'es_recurrente' | 'frecuencia_recurrencia' | 'intervalo_recurrencia' | 'cuotas_totales'>) {
  if (!row.es_recurrente) return 1;
  const interval = row.intervalo_recurrencia && row.intervalo_recurrencia > 0 ? row.intervalo_recurrencia : 1;
  const freq = row.frecuencia_recurrencia || 'mensual';
  const base = freq === 'anual' ? 1 : freq === 'quincenal' ? 24 : freq === 'semanal' ? 52 : freq === 'diario' ? 365 : 12;
  let times = base / interval;
  const cap = Number(row.cuotas_totales);
  if (Number.isFinite(cap) && cap > 0) times = Math.min(times, cap);
  return times;
}

export function annualCost(row: Row) {
  return row.crc * timesPerYear(row);
}

/** Lo que pesa en un mes. Un cobro anual se reparte en doce; una cuota mensual se queda entera. */
function monthlyEquivalent(row: Row) {
  if (!row.es_recurrente) return row.crc;
  if ((row.frecuencia_recurrencia || 'mensual') === 'anual') return annualCost(row) / 12;
  return row.crc;
}

/**
 * Antes de que empiece no cuenta, y un plan de N cuotas se acaba en la última.
 * Un cobro anual entra durante los doce meses previos a su fecha, no solo el mes en que se paga.
 */
function planStillOpen(row: Row, year: number, month: number) {
  const start = parseDay(row.fecha_inicio || row.fecha_emision);
  if (!start) return true;
  const elapsed = (year - start.getFullYear()) * 12 + (month - (start.getMonth() + 1));
  if ((row.frecuencia_recurrencia || 'mensual') === 'anual') return elapsed > -12;
  if (elapsed < 0) return false;
  const total = Number(row.cuotas_totales);
  return !Number.isFinite(total) || total <= 0 || elapsed < total;
}

function isSubscription(row: Row) {
  return SUBSCRIPTION_CATEGORIES.has(row.categoria);
}

/** Hormiga: lo que al mes queda bajo el umbral, aunque el cobro sea anual. */
function isAnt(row: Row) {
  if (isSubscription(row) || row.propiedad) return false;
  const month = monthlyEquivalent(row);
  return month > 0 && month < ANT_LIMIT;
}

export function smallSpending(period: PeriodResponse) {
  const { expenses } = rowsOf(period);
  const personal = expenses.filter((r) => !r.propiedad);
  const rate = period.fx?.venta;
  const year = period.filter?.year;
  const month = period.filter?.month;
  const catalog = (period.recurringExpenses?.length ? withCrc(period.recurringExpenses, 'expense', rate) : personal.filter((r) => r.es_recurrente))
    .filter((r) => !r.propiedad && r.activo !== false)
    .filter((r) => (year && month ? planStillOpen(r, year, month) : true));
  const recurring = catalog
    .filter((r) => isSubscription(r) || isAnt(r))
    .map((r) => ({ ...r, crc: monthlyEquivalent(r) }));
  const oneOff = personal.filter((r) => !r.es_recurrente && isAnt(r));
  // Gustos primero y de mayor a menor: la primera es la que más conviene revisar.
  const subscriptions = recurring
    .filter(isSubscription)
    .sort((a, b) => Number(b.prioridad === 'want') - Number(a.prioridad === 'want') || b.crc - a.crc);
  const ants = [...recurring.filter((r) => !isSubscription(r)), ...oneOff];
  const all = [...recurring, ...oneOff].sort((a, b) => b.crc - a.crc);
  const yearly = catalog.filter((r) => isSubscription(r) || isAnt(r)).reduce((total, row) => total + annualCost(row), 0) + sum(oneOff);
  return { subscriptions, ants, all, monthly: sum(all), yearly };
}
