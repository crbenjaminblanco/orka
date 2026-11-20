import { amountFormatMode } from './amountFormatStore.js'

const currencyFormatters = {
  USD: new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  CRC: new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency: 'CRC',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  MXN: new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  EUR: new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
}

/** Intl often inserts NBSP / thin spaces that look like broken glyphs at small sizes. */
function normalizeMoneySpaces(value) {
  return String(value)
    .replace(/[\u00A0\u202F\u2007\u2009\u200A\uFEFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Keep ₡ visually separate from digits (avoids looking like a weird 0). */
function spaceColonSign(value) {
  return String(value).replace(/₡(?!\s)/g, '₡ ')
}

function currencyPrefix(currency) {
  if (currency === 'CRC') return '₡ '
  if (currency === 'USD') return '$'
  if (currency === 'EUR') return '€'
  return `${currency} `
}

function trimCompactDigits(value, maxFractionDigits) {
  const digits = Math.max(0, Number(maxFractionDigits) || 0)
  if (digits === 0) return String(Math.round(value))
  return value.toFixed(digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
}

/**
 * Abbreviated money for dense UI: K (≥1 000) / M (≥1 000 000).
 * Small amounts stay full precision.
 */
export function formatAmountAbbreviated(amount, currency) {
  const n = Number(amount)
  const value = Number.isFinite(n) ? n : 0
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  const prefix = currencyPrefix(currency)

  if (abs >= 1_000_000) {
    const scaled = abs / 1_000_000
    const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2
    return `${sign}${prefix}${trimCompactDigits(scaled, digits)}M`
  }

  if (abs >= 1_000) {
    const scaled = abs / 1_000
    const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2
    return `${sign}${prefix}${trimCompactDigits(scaled, digits)}K`
  }

  return formatAmount(value, currency)
}

/** Full money display. Always 2 fraction digits. */
export function formatAmount(amount, currency) {
  const formatter = currencyFormatters[currency]
  if (formatter) {
    return spaceColonSign(normalizeMoneySpaces(formatter.format(amount ?? 0)))
  }

  const formatted = new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount ?? 0)
  return normalizeMoneySpaces(`${currency} ${formatted}`)
}

/**
 * Preferencia de UI (`amountFormatMode`): `full` | `compact` (K / M).
 * Lee el ref en render para que los templates reaccionen al cambio.
 */
export function formatAmountCompact(amount, currency) {
  if (amountFormatMode.value === 'compact') {
    return formatAmountAbbreviated(amount, currency)
  }
  return formatAmount(amount, currency)
}

/** Round to 2 dp (mirror backend money.roundMoney). */
export function roundMoney(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100) / 100
}

export function formatDate(isoString) {
  if (!isoString) return '-'
  // Date-only (YYYY-MM-DD) as local midnight — avoid UTC day shift
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(isoString))
    ? `${isoString}T00:00:00`
    : isoString
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateHeader(isoString) {
  if (!isoString) return '-'
  const date = new Date(isoString)
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'long',
  }).format(date).toUpperCase()
}

export function getDateKey(isoString) {
  if (!isoString) return 'no-date'
  return isoString.slice(0, 10)
}

export function groupByDate(items) {
  const groups = new Map()

  for (const item of items) {
    const key = getDateKey(item.fecha_emision)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }

  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, entries]) => ({
      key,
      header: formatDateHeader(`${key}T00:00:00`),
      entries,
    }))
}

export function formatBillingDay(day, t) {
  if (day == null) return t('accounts.noBillingCycle')
  return t('accounts.dayOfMonth', { day })
}

export function formatBillingDayValue(day) {
  if (day == null) return '-'
  return String(day)
}

export function formatRecurrenceFrequency(frequency, t, interval = 1) {
  if (!frequency) return t('common.none')

  const every = interval ?? 1
  if (every > 1) {
    const unitKey = `frequency.units.${frequency}`
    const unit = t(unitKey)
    return t('frequency.every', { interval: every, unit })
  }

  const key = `frequency.${frequency}`
  return t(key) === key ? frequency : t(key)
}

export function resolveChipVariant(label = '') {
  const value = label.toLowerCase()
  if (value.includes('fuerteventura') || value.includes('zarcero')) return 'property'
  if (value.includes('ella')) return 'account'
  if (value.includes('hipoteca')) return 'property'
  if (value.includes('extrafinanciamiento')) return 'credit'
  if (value.includes('tasa 0')) return 'neutral'
  return 'default'
}

/** Annual interest rate for UI (e.g. 8,64). */
export function formatPercent(value, { digits = 2 } = {}) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  return new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(n)
}
