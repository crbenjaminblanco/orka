export const PAY_DAY_MIN = 1
export const PAY_DAY_MAX = 31

/** Restrict stored pay-day input to a valid calendar day (1-31). */
export function clampPayDay(day, fallback = PAY_DAY_MIN) {
  if (!Number.isFinite(day)) return fallback
  return Math.min(PAY_DAY_MAX, Math.max(PAY_DAY_MIN, Math.round(day)))
}

/** For a given month: use pay day, or last day if month is shorter. */
export function resolvePayDayForMonth(year, month, dayOfMonth) {
  const maxDay = new Date(year, month, 0).getDate()
  return Math.min(clampPayDay(dayOfMonth), maxDay)
}

export function extractPayDay(value, fallback) {
  if (typeof value === 'number') return clampPayDay(value, fallback)
  if (typeof value === 'string' && value.includes('-')) {
    const parsed = new Date(`${value}T00:00:00`).getDate()
    return clampPayDay(parsed, fallback)
  }
  return fallback
}

export function clampRate(value, fallback = 0) {
  if (!Number.isFinite(value)) return fallback
  return Math.min(1, Math.max(0, value))
}

export function clampAmount(value, fallback = 0) {
  if (!Number.isFinite(value)) return fallback
  return Math.max(0, value)
}

export function sanitizeSalaryInput(key, value, fallback) {
  if (key === 'firstFortnightPayDay' || key === 'secondFortnightPayDay') {
    return clampPayDay(value, fallback)
  }
  if (key === 'aguinaldoMonthsWorked') {
    if (!Number.isFinite(value)) return fallback
    return Math.min(12, Math.max(0, Math.round(value)))
  }
  if (key === 'cajaRate' || key === 'firstFortnightRate') {
    return clampRate(value, fallback)
  }
  if (
    key === 'annualBaseSalary' ||
    key === 'extraAmount' ||
    key === 'overtime' ||
    key === 'bonus' ||
    key === 'taxCredit'
  ) {
    return clampAmount(value, fallback)
  }
  return value
}
