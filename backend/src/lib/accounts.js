import { resolvePayDayForMonth } from './salary.js'

/** Match `cuenta` ("Promerica USD") to `cuentas.json` (`nombre`: "Promerica"). */
export function matchAccountByCuenta(cuenta, accounts) {
  const raw = String(cuenta || '').trim().toLowerCase()
  if (!raw || !Array.isArray(accounts)) return null

  let best = null
  let bestLen = -1
  for (const account of accounts) {
    const name = String(account?.nombre || '').trim()
    if (!name) continue
    const key = name.toLowerCase()
    if (raw === key || raw.startsWith(`${key} `)) {
      if (name.length > bestLen) {
        best = account
        bestLen = name.length
      }
    }
  }
  return best
}

function accountDay(account, field) {
  const day = Number(account?.[field])
  if (!Number.isFinite(day) || day < 1 || day > 31) return null
  return day
}

/** Day you actually pay the card. */
export function accountPayDay(account) {
  return accountDay(account, 'fecha_pago')
}

/** Official card due date. */
export function accountDueDay(account) {
  return accountDay(account, 'fecha_limite')
}

export function accountCutDay(account) {
  return accountDay(account, 'fecha_corte')
}

/** Next calendar date with `dayOfMonth` on or after `fromDate`. */
export function nextAccountDate(fromDate, dayOfMonth) {
  if (!fromDate || dayOfMonth == null) return null
  const year = fromDate.getFullYear()
  const month = fromDate.getMonth() + 1
  const day = resolvePayDayForMonth(year, month, dayOfMonth)
  const sameMonth = new Date(year, month - 1, day)
  if (sameMonth.getTime() >= fromDate.getTime()) return sameMonth
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  const nextDay = resolvePayDayForMonth(nextYear, nextMonth, dayOfMonth)
  return new Date(nextYear, nextMonth - 1, nextDay)
}

/**
 * Card cash dates for a charge/installment on `emissionDate`.
 * Uses statement cut-off when present, then pay day / official due day.
 */
export function scheduleAccountDates(emissionDate, account) {
  const payDay = accountPayDay(account)
  if (!payDay || !emissionDate) return null
  const cutDay = accountCutDay(account)
  const anchor = cutDay != null ? nextAccountDate(emissionDate, cutDay) : emissionDate
  if (!anchor) return null
  return {
    pay: nextAccountDate(anchor, payDay),
    due: nextAccountDate(anchor, accountDueDay(account) ?? payDay),
  }
}
