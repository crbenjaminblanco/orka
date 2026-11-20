/**
 * Pay-by-weekday between consecutive pay days (Erika / quincena CR).
 *
 * Window closed on the pay day: (previous pay day, this pay day].
 * Example: dias_pago [14, 28]
 *   - 28 pays Mon/Wed/Fri after the 14th through the 28th
 *   - 14 pays Mon/Wed/Fri after the previous 28th through the 14th
 */

import { parseLocalDate } from './dateFilter.js'
import { mulMoney } from './money.js'
import { resolvePayDayForMonth } from './salary.js'

const WEEKDAY_INDEX = {
  dom: 0,
  domingo: 0,
  sun: 0,
  lun: 1,
  lunes: 1,
  mon: 1,
  mar: 2,
  martes: 2,
  tue: 2,
  mie: 3,
  mié: 3,
  miercoles: 3,
  miércoles: 3,
  wed: 3,
  jue: 4,
  jueves: 4,
  thu: 4,
  vie: 5,
  viernes: 5,
  fri: 5,
  sab: 6,
  sáb: 6,
  sabado: 6,
  sábado: 6,
  sat: 6,
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date, days) {
  const next = startOfDay(date)
  next.setDate(next.getDate() + days)
  return next
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function toISO(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T00:00:00`
}

function payDateInMonth(year, month, dayOfMonth) {
  const day = resolvePayDayForMonth(year, month, dayOfMonth)
  return startOfDay(new Date(year, month - 1, day))
}

function normalizePayDays(raw) {
  const days = [...new Set((raw || []).map((d) => Number(d)).filter((d) => Number.isFinite(d) && d >= 1 && d <= 31))]
  days.sort((a, b) => a - b)
  return days
}

function normalizeWeekdays(raw) {
  const set = new Set()
  for (const value of raw || []) {
    if (typeof value === 'number' && value >= 0 && value <= 6) {
      set.add(value)
      continue
    }
    const key = String(value || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    if (key in WEEKDAY_INDEX) set.add(WEEKDAY_INDEX[key])
    else if (/^[0-6]$/.test(key)) set.add(Number(key))
  }
  return set
}

export function parseWorkdayPaySpec(item) {
  const weekdays = normalizeWeekdays(item?.dias_laborales)
  if (weekdays.size === 0) return null

  const payDays = normalizePayDays(item?.dias_pago)
  if (payDays.length < 2) return null

  const perDay = Number(item.monto_dia != null ? item.monto_dia : item.monto)
  if (!Number.isFinite(perDay) || perDay < 0) return null

  return { weekdays, payDays, perDay }
}

export function previousPayDate(payDate, payDays) {
  const days = normalizePayDays(payDays)
  if (!days.length || !payDate) return null

  const year = payDate.getFullYear()
  const month = payDate.getMonth() + 1
  const currentDay = payDate.getDate()
  const earlier = days.filter((day) => day < currentDay)

  if (earlier.length) {
    return payDateInMonth(year, month, earlier[earlier.length - 1])
  }

  const prevMonth = month === 1 ? 12 : month - 1
  const prevYear = month === 1 ? year - 1 : year
  return payDateInMonth(prevYear, prevMonth, days[days.length - 1])
}

/** Next scheduled payday on or after `date` (window closes on that payday). */
export function nextPayDateOnOrAfter(date, payDays) {
  const days = normalizePayDays(payDays)
  if (!days.length || !date) return null

  const start = startOfDay(date)
  const year = start.getFullYear()
  const month = start.getMonth() + 1

  for (const dayOfMonth of days) {
    const pay = payDateInMonth(year, month, dayOfMonth)
    if (pay.getTime() >= start.getTime()) return pay
  }

  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  return payDateInMonth(nextYear, nextMonth, days[0])
}

/** Matching weekdays in (start, end]. */
export function listWeekdaysAfterThrough(start, end, weekdays) {
  if (!start || !end) return []
  const dates = []
  let cursor = addDays(start, 1)
  const last = startOfDay(end)
  while (cursor.getTime() <= last.getTime()) {
    if (weekdays.has(cursor.getDay())) dates.push(startOfDay(cursor))
    cursor = addDays(cursor, 1)
  }
  return dates
}

/** Count matching weekdays in (start, end]. */
export function countWeekdaysAfterThrough(start, end, weekdays) {
  return listWeekdaysAfterThrough(start, end, weekdays).length
}

/**
 * One row per workday in the payday window.
 * fecha_emision = the workday; fecha_pago = the scheduled payday.
 * Returns null when the item is not a workday-pay spec.
 */
export function expandWorkdayPayRows(item, payIso) {
  const spec = parseWorkdayPaySpec(item)
  if (!spec) return null

  const payDate = payIso instanceof Date ? startOfDay(payIso) : parseLocalDate(payIso)
  if (!payDate) return []

  const prev = previousPayDate(payDate, spec.payDays)
  const payIsoOut = toISO(payDate)
  return listWeekdaysAfterThrough(prev, payDate, spec.weekdays).map((day) => ({
    fecha_emision: toISO(day),
    fecha_pago: payIsoOut,
    monto: spec.perDay,
    monto_dia: spec.perDay,
  }))
}

export function computeWorkdayPay(item, iso) {
  const spec = parseWorkdayPaySpec(item)
  if (!spec) return null

  const payDate = iso instanceof Date ? startOfDay(iso) : parseLocalDate(iso)
  if (!payDate) return null

  const prev = previousPayDate(payDate, spec.payDays)
  const dias = countWeekdaysAfterThrough(prev, payDate, spec.weekdays)
  return {
    dias,
    monto_dia: spec.perDay,
    monto: mulMoney(spec.perDay, dias),
  }
}

export function applyWorkdayPay(item, iso) {
  const computed = computeWorkdayPay(item, iso)
  if (!computed) return item
  return {
    ...item,
    monto: computed.monto,
    monto_dia: computed.monto_dia,
    dias_laborales_count: computed.dias,
  }
}
