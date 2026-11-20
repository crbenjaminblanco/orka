import { accountPayDay, matchAccountByCuenta, scheduleAccountDates } from './accounts.js'
import { resolvePayDayForMonth } from './salary.js'
import { addMoney, subMoney } from './money.js'
import { isInstallmentDueOnDate } from './loanCompute.js'
import { applyWorkdayPay, expandWorkdayPayRows, nextPayDateOnOrAfter, previousPayDate } from './workdayPay.js'
import {
  getAnchorDate,
  getISOWeekRange,
  getItemDate,
  getMonthsMatchingFilter,
  matchesPeriod,
  parseDateParts,
  parseLocalDate,
} from './dateFilter.js'

function pad2(n) {
  return String(n).padStart(2, '0')
}

function toISO(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}T00:00:00`
}

function toISOFromDate(date) {
  return toISO(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

function shiftRelativeDate(originalAnchorIso, originalTargetIso, newAnchorIso) {
  const anchor = parseLocalDate(originalAnchorIso)
  const target = parseLocalDate(originalTargetIso)
  const nextAnchor = parseLocalDate(newAnchorIso)
  if (!target) return originalTargetIso
  if (!anchor || !nextAnchor) return originalTargetIso
  const diffDays = Math.round((target.getTime() - anchor.getTime()) / 86400000)
  const shifted = new Date(nextAnchor)
  shifted.setDate(shifted.getDate() + diffDays)
  return toISO(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate())
}

function itemPaysFromAccount(item, accounts) {
  return accountPayDay(matchAccountByCuenta(item?.cuenta, accounts)) != null
}

function itemPaysOnSchedule(item) {
  return Array.isArray(item?.dias_pago) && item.dias_pago.length >= 2
}

function occurrenceInPeriod(occ, filter, accounts) {
  if ((itemPaysFromAccount(occ, accounts) || itemPaysOnSchedule(occ)) && occ.fecha_pago) {
    return matchesPeriod(occ.fecha_pago, filter)
  }
  return matchesPeriod(getItemDate(occ), filter)
}

function cloneWithOccurrenceDate(item, iso, accounts) {
  const next = { ...item, fecha_emision: iso, _recurrenceInstance: true }
  const scheduled = scheduleAccountDates(
    parseLocalDate(iso),
    matchAccountByCuenta(item.cuenta, accounts),
  )
  if (scheduled) {
    if (scheduled.pay) next.fecha_pago = toISOFromDate(scheduled.pay)
    if (scheduled.due) next.fecha_limite = toISOFromDate(scheduled.due)
    return next
  }
  if (item.fecha_pago) next.fecha_pago = shiftRelativeDate(item.fecha_emision, item.fecha_pago, iso)
  if (item.fecha_limite) next.fecha_limite = shiftRelativeDate(item.fecha_emision, item.fecha_limite, iso)
  return next
}

function withScheduledPayDate(item, emissionIso) {
  if (!Array.isArray(item.dias_pago) || item.dias_pago.length < 2) return item
  const emission = parseLocalDate(emissionIso)
  const pay = nextPayDateOnOrAfter(emission, item.dias_pago)
  if (!pay) return item
  const payIso = toISO(pay.getFullYear(), pay.getMonth() + 1, pay.getDate())
  const next = { ...item, fecha_pago: payIso }
  if (item.fecha_limite) next.fecha_limite = payIso
  return next
}

function occurrencesForPayDate(item, iso, accounts) {
  const rows = expandWorkdayPayRows(item, iso)
  if (rows) {
    return rows.map((row) => ({
      ...item,
      fecha_emision: row.fecha_emision,
      fecha_pago: row.fecha_pago,
      fecha_limite: row.fecha_pago,
      monto: row.monto,
      monto_dia: row.monto_dia,
      dias_laborales_count: 1,
      _recurrenceInstance: true,
    }))
  }
  return [
    withScheduledPayDate(
      applyWorkdayPay(cloneWithOccurrenceDate(item, iso, accounts), iso),
      iso,
    ),
  ]
}

function monthsDiff(anchor, year, month) {
  return (year - anchor.year) * 12 + (month - anchor.month)
}

function yearsDiff(anchor, year) {
  return year - anchor.year
}

function getDateRangeForFilter(filter) {
  switch (filter.granularity) {
    case 'all': {
      const fromYear = Number.isFinite(Number(filter.fromYear)) ? Number(filter.fromYear) : 2020
      return {
        start: new Date(fromYear, 0, 1),
        end: getAnchorDate(filter),
      }
    }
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

function monthsForExpansion(filter, extraPreviousMonth = false) {
  const months = getMonthsMatchingFilter(filter)
  if (!extraPreviousMonth || months.length === 0) return months
  const first = months[0]
  const month = first.month === 1 ? 12 : first.month - 1
  const year = first.month === 1 ? first.year - 1 : first.year
  if (months.some((entry) => entry.year === year && entry.month === month)) return months
  return [{ year, month }, ...months]
}

function expandMonthly(item, anchor, filter, { extraPreviousMonth = false, skipPeriodMatch = false } = {}) {
  const interval = item.intervalo_recurrencia ?? 1
  const dates = []

  for (const { year, month } of monthsForExpansion(filter, extraPreviousMonth)) {
    const diff = monthsDiff(anchor, year, month)
    if (diff < 0 || diff % interval !== 0) continue
    const day = resolvePayDayForMonth(year, month, anchor.day)
    const iso = toISO(year, month, day)
    if (skipPeriodMatch || matchesPeriod(iso, filter)) dates.push(iso)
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

/** Weekly (etc.) occurrences that fall in each scheduled payday window of the period. */
function expandByDaysInPayWindows(item, anchor, filter, stepDays) {
  const interval = item.intervalo_recurrencia ?? 1
  const step = stepDays * interval
  const stepMs = step * 86400000
  const paydayIsos = expandMonthDays(item, filter, item.dias_pago)
  const dates = []
  const seen = new Set()
  const anchorTime = new Date(anchor.year, anchor.month - 1, anchor.day).getTime()

  for (const payIso of paydayIsos) {
    const payDate = parseLocalDate(payIso)
    const prev = previousPayDate(payDate, item.dias_pago)
    if (!payDate || !prev) continue
    const startTime = prev.getTime()
    const endTime = payDate.getTime()

    let n = Math.max(0, Math.ceil((startTime + 86400000 - anchorTime) / stepMs))
    while (true) {
      const occTime = anchorTime + n * stepMs
      if (occTime > endTime) break
      if (occTime > startTime) {
        const d = new Date(occTime)
        const iso = toISO(d.getFullYear(), d.getMonth() + 1, d.getDate())
        if (!seen.has(iso)) {
          seen.add(iso)
          dates.push(iso)
        }
      }
      n += 1
    }
  }

  return dates
}

/** Préstamo o gasto cancelado antes de tiempo: no se cobra después de `fecha_cancelacion`. */
function payDateAfterCancel(item, occ) {
  if (!item.fecha_cancelacion) return false
  const pay = String(occ.fecha_pago || occ.fecha_emision || '').slice(0, 10)
  return pay > String(item.fecha_cancelacion).slice(0, 10)
}

function expandRecurringItem(item, filter, accounts) {
  const anchor = parseDateParts(getItemDate(item))
  if (!anchor) return []

  const payFromAccount = itemPaysFromAccount(item, accounts)
  const freq = item.frecuencia_recurrencia || 'mensual'
  const uniquePay =
    item.pago_unico === true && Array.isArray(item.dias_pago) && item.dias_pago.length > 0
  let dates

  if (uniquePay) {
    dates = expandMonthDays(item, filter, item.dias_pago)
  } else {
    switch (freq) {
      case 'mensual':
        dates = expandMonthly(item, anchor, filter, {
          extraPreviousMonth: payFromAccount,
          skipPeriodMatch: payFromAccount,
        })
        break
      case 'anual':
        dates = expandAnnual(item, anchor, filter)
        break
      case 'semanal':
        dates =
          Array.isArray(item.dias_pago) && item.dias_pago.length > 0
            ? expandByDaysInPayWindows(item, anchor, filter, 7)
            : expandByDays(item, anchor, filter, 7)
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
  }

  return dates
    .filter((iso) => isInstallmentDueOnDate(item, iso))
    .flatMap((iso) => occurrencesForPayDate(item, iso, accounts))
    .filter((occ) => occurrenceInPeriod(occ, filter, accounts))
    .filter((occ) => !payDateAfterCancel(item, occ))
    .filter((occ) => Number(occ.monto) > 0)
}

export function expandRecurringForPeriod(items, filter, { accounts } = {}) {
  const result = []

  items.forEach((item, index) => {
    if (item.activo === false) return

    if (!item.es_recurrente) {
      const date = getItemDate(item)
      if (!date || !isInstallmentDueOnDate(item, date)) return
      for (const occ of occurrencesForPayDate(item, date, accounts)) {
        if (occurrenceInPeriod(occ, filter, accounts) && !payDateAfterCancel(item, occ) && Number(occ.monto) > 0) {
          result.push({ ...occ, _originalIndex: index })
        }
      }
      return
    }

    for (const occ of expandRecurringItem(item, filter, accounts)) {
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
