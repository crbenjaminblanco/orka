import type { MonthKey } from '@/api/client';
import { getLocale, translate } from '@/i18n';

const MONTHS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const MONTHS_SHORT = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const WEEKDAYS = {
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export function dayOfMonth(date = new Date()) {
  const name = MONTHS[getLocale()][date.getMonth()];
  return getLocale() === 'en' ? `${name} ${date.getDate()}` : `${date.getDate()} de ${name}`;
}

/** "martes 29" / "Tuesday 29": el día, sin repetir el mes que ya está arriba. */
export function weekdayAndDay(date = new Date()) {
  const weekday = WEEKDAYS[getLocale()][date.getDay()];
  const label = getLocale() === 'en' ? weekday.charAt(0).toUpperCase() + weekday.slice(1) : weekday;
  return `${label} ${date.getDate()}`;
}

export function currentMonth(): MonthKey {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function shiftMonth({ year, month }: MonthKey, delta: number): MonthKey {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function monthLabel({ year, month }: MonthKey, withYear = true) {
  const name = MONTHS[getLocale()][month - 1];
  const cap = name.charAt(0).toUpperCase() + name.slice(1);
  return withYear ? `${cap} ${year}` : cap;
}

export function monthShort({ month }: MonthKey) {
  return MONTHS_SHORT[getLocale()][month - 1];
}

/** Fecha del API ("2026-11-28T00:00:00" o "2026-11-28") como fecha local. */
export function parseDay(value?: string) {
  if (!value) return null;
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function dayKey(value?: string) {
  return value ? value.slice(0, 10) : '';
}

export function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** "Hoy", "Mañana", "Viernes 28", "28 nov 2027". */
export function dayHeading(value?: string) {
  const date = parseDay(value);
  if (!date) return translate('common.noDate');
  const today = startOfToday();
  const diff = Math.round((date.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return translate('common.todayWord');
  if (diff === 1) return translate('common.tomorrow');
  if (diff === -1) return translate('common.yesterday');
  const weekday = WEEKDAYS[getLocale()][date.getDay()];
  if (date.getFullYear() !== today.getFullYear()) {
    return `${date.getDate()} ${MONTHS_SHORT[getLocale()][date.getMonth()]} ${date.getFullYear()}`;
  }
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()}`;
}

/** "jul 2053". */
export function monthYear(value?: string) {
  const date = parseDay(value);
  if (!date) return null;
  return `${MONTHS_SHORT[getLocale()][date.getMonth()]} ${date.getFullYear()}`;
}

export function shortDate(value?: string) {
  const date = parseDay(value);
  if (!date) return '—';
  return `${date.getDate()} ${MONTHS_SHORT[getLocale()][date.getMonth()]}`;
}

export function longDate(value?: string) {
  const date = parseDay(value);
  if (!date) return '—';
  const months = MONTHS[getLocale()];
  return getLocale() === 'en'
    ? `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
    : `${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
}

export function daysUntil(value?: string) {
  const date = parseDay(value);
  if (!date) return null;
  return Math.round((date.getTime() - startOfToday().getTime()) / 86_400_000);
}
