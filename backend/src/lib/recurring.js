import { resolvePayDayForMonth } from './salary.js'
import { addMoney, subMoney } from './money.js'
import {
  getAnchorDate,
  getISOWeekRange,
  getItemDate,
  getMonthsMatchingFilter,
  matchesPeriod,
  parseDateParts,
} from './dateFilter.js'

function pad2(n) {
  return String(n).padStart(2, '0')
}

function toISO(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}T00:00:00`
}

function cloneWithOccurrenceDate(item, iso) {
  const next = { ...item, fecha_emision: iso, _recurrenceInstance: true }
  if (item.fecha_pago) next.fecha_pago = iso
  if (item.fecha_limite) next.fecha_limite = iso
  return next
}

function monthsDiff(anchor, year, month) {
  return (year - anchor.year) * 12 + (month - anchor.month)
}

function yearsDiff(anchor, year) {
  return year - anchor.year
}

function getDateRangeForFilter(filter) {
  switch (filter.granularity) {
    case 'day':
      return { start: getAnchorDate(filter), end: getAnchorDate(filter) }
    case 'week': {
      const { start, end } = getISOWeekRange(filter.weekYear, filter.week)
      return { start, end }
    }
    case 'month':
      return {
        start: new Date(filter.year, filter.month - 1, 1),
        end: new Date(filter.year, filter.month, 0),
      }
    case 'quarter': {
      const startMonth = (filter.quarter - 1) * 3
      return {
        start: new Date(filter.year, startMonth, 1),
        end: new Date(filter.year, startMonth + 3, 0),
      }
    }
    case 'year':
      return {
        start: new Date(filter.year, 0, 1),
        end: new Date(filter.year, 11, 31),
      }
    default:
      return { start: getAnchorDate(filter), end: getAnchorDate(filter) }
  }
}

function expandMonthly(item, anchor, filter) {
  const interval = item.intervalo_recurrencia ?? 1
  const dates = []

  for (const { year, month } of getMonthsMatchingFilter(filter)) {
    const diff = monthsDiff(anchor, year, month)
    if (diff < 0 || diff % interval !== 0) continue
    const day = resolvePayDayForMonth(year, month, anchor.day)
    const iso = toISO(year, month, day)
    if (matchesPeriod(iso, filter)) dates.push(iso)
  }

  return dates
}

/** Fixed calendar days each month (e.g. [14, 28] for quincena CR). */
function expandMonthDays(item, filter, daysOfMonth) {
  const dates = []
  const days = [...new Set(daysOfMonth.map((d) => Number(d)).filter((d) => Number.isFinite(d) && d >= 1))]
    .sort((a, b) => a - b)

  for (const { year, month } of getMonthsMatchingFilter(filter)) {
    for (const dayOfMonth of days) {
      const day = resolvePayDayForMonth(year, month, dayOfMonth)
      const iso = toISO(year, month, day)
      if (matchesPeriod(iso, filter)) dates.push(iso)
    }
  }

  return dates
}

function expandAnnual(item, anchor, filter) {
  const interval = item.intervalo_recurrencia ?? 1
  const dates = []

  for (const { year, month } of getMonthsMatchingFilter(filter)) {
    if (month !== anchor.month) continue
    const diff = yearsDiff(anchor, year)
    if (diff < 0 || diff % interval !== 0) continue
    const day = resolvePayDayForMonth(year, month, anchor.day)
    const iso = toISO(year, month, day)
    if (matchesPeriod(iso, filter)) dates.push(iso)
  }

  return dates
}

function expandByDays(item, anchor, filter, stepDays) {
  const interval = item.intervalo_recurrencia ?? 1
  const step = stepDays * interval
  const { start, end } = getDateRangeForFilter(filter)
  const anchorTime = new Date(anchor.year, anchor.month - 1, anchor.day).getTime()
  const startTime = start.getTime()
  const endTime = end.getTime()
  const dates = []

  let n = Math.max(0, Math.ceil((startTime - anchorTime) / (step * 86400000)))

  while (true) {
    const occTime = anchorTime + n * step * 86400000
    if (occTime > endTime) break
    if (occTime >= startTime) {
      const d = new Date(occTime)
      const iso = toISO(d.getFullYear(), d.getMonth() + 1, d.getDate())
      if (matchesPeriod(iso, filter)) dates.push(iso)
    }
    n += 1
  }

  return dates
}

function expandRecurringItem(item, filter) {
  const anchor = parseDateParts(getItemDate(item))
  if (!anchor) return []

  const freq = item.frecuencia_recurrencia || 'mensual'
  let dates

  switch (freq) {
    case 'mensual':
      dates = expandMonthly(item, anchor, filter)
      break
    case 'anual':
      dates = expandAnnual(item, anchor, filter)
      break
    case 'semanal':
      dates = expandByDays(item, anchor, filter, 7)
      break
    case 'quincenal':
      if (Array.isArray(item.dias_pago) && item.dias_pago.length > 0) {
        dates = expandMonthDays(item, filter, item.dias_pago)
      } else {
        dates = expandByDays(item, anchor, filter, 14)
      }
      break
    case 'diario':
      dates = expandByDays(item, anchor, filter, 1)
      break
    default:
      dates = expandMonthly(item, anchor, filter)
  }

  return dates.map((iso) => cloneWithOccurrenceDate(item, iso))
}

export function expandRecurringForPeriod(items, filter) {
  const result = []

  items.forEach((item, index) => {
    if (item.activo === false) return

    if (!item.es_recurrente) {
      if (matchesPeriod(getItemDate(item), filter)) {
        result.push({ ...item, _originalIndex: index })
      }
      return
    }

    for (const occ of expandRecurringItem(item, filter)) {
      result.push({ ...occ, _originalIndex: index })
    }
  })

  return result
}

function sumByCurrency(items) {
  const totals = {}
  for (const item of items) {
    const code = item.tipo_moneda
    totals[code] = addMoney(totals[code] || 0, item.monto)
  }
  return totals
}

export function buildBalanceByCurrency(expenses, income, loans) {
  const expenseTotals = sumByCurrency(expenses)
  const incomeTotals = sumByCurrency(income)
  const loanTotals = sumByCurrency(loans)

  const currencies = new Set([
    ...Object.keys(expenseTotals),
    ...Object.keys(incomeTotals),
    ...Object.keys(loanTotals),
  ])

  const result = {}

  for (const currency of currencies) {
    const inc = incomeTotals[currency] || 0
    const exp = expenseTotals[currency] || 0
    const loan = loanTotals[currency] || 0
    result[currency] = {
      total: subMoney(subMoney(inc, exp), loan),
      breakdown: { income: inc, expense: exp, loan },
    }
  }

  return result
}
