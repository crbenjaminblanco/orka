import {
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  displayCurrencyForFilter,
  isCombinedCurrencyTab,
} from '@/constants/currencyFilter'
import {
  categoryGroupLabelKey,
  resolveCategoryMeta,
} from '@/utils/expenseTaxonomy'
import { toCrc, toUsd } from '@/composables/useFxRate'
import { formatAccountName } from '@/utils/accounts'
import { isExpensePriority, resolveLoanTitle } from '@/utils/transactionTitle'

/** Prefer backend monto_crc; else convert with FX; else native CRC only. */
export function amountInCrc(item, { field = 'monto', crcField = 'monto_crc' } = {}) {
  if (item?.[crcField] != null) return Number(item[crcField]) || 0
  const n = Number(item?.[field]) || 0
  const converted = toCrc(n, item?.tipo_moneda)
  if (converted != null) return converted
  if (item?.tipo_moneda === 'CRC') return n
  return 0
}

/** All amounts in USD (native USD or CRC÷venta). */
export function amountInUsd(item, { field = 'monto', crcField = 'monto_crc' } = {}) {
  if (item?.tipo_moneda === 'USD') return Number(item?.[field]) || 0
  const crc = amountInCrc(item, { field, crcField })
  if (crc <= 0) return 0
  return toUsd(crc, 'CRC') ?? 0
}

/**
 * Amount for currency filter.
 * @param {string} currencyTab
 */
export function amountForCurrencyTab(item, currencyTab = CURRENCY_FILTER_TOTAL, opts = {}) {
  if (!currencyTab || currencyTab === CURRENCY_FILTER_TOTAL) return amountInCrc(item, opts)
  if (currencyTab === CURRENCY_FILTER_USD_ALL) return amountInUsd(item, opts)
  if (item?.tipo_moneda !== currencyTab) return 0
  const field = opts.field || 'monto'
  return Number(item?.[field]) || 0
}

export function displayCurrencyForTab(currencyTab = CURRENCY_FILTER_TOTAL) {
  return displayCurrencyForFilter(currencyTab)
}

export { isCombinedCurrencyTab }

function pushBucket(map, key, label, tone, value) {
  if (!map.has(key)) map.set(key, { key, label, tone, value: 0 })
  map.get(key).value += value
}

/** Hub / chart kinds for portfolio loans. */
export const LOAN_KIND = Object.freeze({
  ZERO: 'zero',
  CONSUMER: 'consumer',
  MORTGAGE: 'mortgage',
})

/**
 * Canonical loan classification (single source of truth).
 *
 * Conventions (`prestamos.json` `label`):
 * - `Hipoteca` (+ categoria Realty) → mortgage
 * - `Tasa 0` / rate ≤ 0 → zero
 * - `Extrafinanciamiento` and other interest-bearing → consumer
 */
export function classifyLoanKind(item) {
  if (!item) return LOAN_KIND.CONSUMER

  const label = String(item.label || '').trim().toLowerCase()
  const categoria = String(item.categoria || '').trim().toLowerCase()
  const rate = Number(item.porcentaje_interes_anual)

  const isMortgage =
    label === 'hipoteca' ||
    label.includes('hipoteca') ||
    label === 'mortgage' ||
    categoria === 'realty' ||
    categoria === 'hipoteca' ||
    categoria === 'housing'

  if (isMortgage) return LOAN_KIND.MORTGAGE

  const labeledZero =
    label.includes('tasa 0') ||
    label.includes('tasa0') ||
    label.includes('0%') ||
    /\bzero\b/.test(label)

  if (labeledZero) return LOAN_KIND.ZERO
  if (Number.isFinite(rate) && rate <= 0) return LOAN_KIND.ZERO

  return LOAN_KIND.CONSUMER
}

export function isMortgageLoan(item) {
  return classifyLoanKind(item) === LOAN_KIND.MORTGAGE
}

export function isZeroRateLoan(item) {
  return classifyLoanKind(item) === LOAN_KIND.ZERO
}

export function isConsumerLoan(item) {
  return classifyLoanKind(item) === LOAN_KIND.CONSUMER
}

/** Split portfolio into hub buckets (order: zero → consumer → mortgage). */
export function partitionLoansByKind(items) {
  const zero = []
  const consumer = []
  const mortgage = []
  for (const item of items || []) {
    const kind = classifyLoanKind(item)
    if (kind === LOAN_KIND.ZERO) zero.push(item)
    else if (kind === LOAN_KIND.MORTGAGE) mortgage.push(item)
    else consumer.push(item)
  }
  return { zero, consumer, mortgage }
}

function loanToneFor(item, label) {
  const kind = classifyLoanKind(item)
  if (kind === LOAN_KIND.MORTGAGE) return 'mortgage'
  if (kind === LOAN_KIND.ZERO) return 'zero'
  const lower = String(label || item?.label || '').toLowerCase()
  if (lower.includes('extra')) return 'extra'
  return 'loan'
}

/** Detail-style label: product · origin/note (unique per loan). */
function loanDetailLabel(item) {
  const product = String(item?.label || resolveLoanTitle(item) || '—').trim()
  const detail = String(item?.origen || item?.nota || '').trim()
  if (detail && detail !== product && !product.toLowerCase().includes(detail.toLowerCase())) {
    return `${product} · ${detail}`
  }
  return product
}

function loanRowKey(item, prefix) {
  const id =
    item?._originalIndex ??
    item?.id ??
    `${item?.fecha_inicio || item?.fecha_emision || ''}-${item?.origen || ''}-${item?.monto_credito ?? item?.monto ?? ''}`
  return `${prefix}:${id}`
}

/**
 * Build chart segments for a finance tab.
 * @param {{ t, te, currencyTab?: string }} options
 */
export function buildTabChartSegments(items, type, { t, te, currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const list = Array.isArray(items) ? items : []
  const map = new Map()
  const amountOf = (item, opts) => amountForCurrencyTab(item, currencyTab, opts)

  if (type === 'expense') {
    for (const item of list) {
      const value = amountOf(item)
      if (value <= 0) continue
      if (isExpensePriority(item.prioridad)) {
        pushBucket(
          map,
          `p:${item.prioridad}`,
          t(`transaction.priority.${item.prioridad}`),
          item.prioridad,
          value,
        )
      } else {
        pushBucket(map, 'p:other', t('charts.ungrouped'), 'neutral', value)
      }
    }
  } else if (type === 'income') {
    for (const item of list) {
      const value = amountOf(item)
      if (value <= 0) continue

      let key
      let label
      let tone = 'income'

      if (item._aguinaldo || /aguinaldo/i.test(String(item.categoria || ''))) {
        key = 'aguinaldo'
        label = t('charts.incomeSources.aguinaldo')
        tone = 'aguinaldo'
      } else if (item._salarySource || /salario/i.test(String(item.categoria || ''))) {
        key = 'salary'
        label = t('charts.incomeSources.salary')
        tone = 'salary'
      } else {
        const tag = String(item.label || item.categoria || '').trim() || t('charts.ungrouped')
        key = `other:${tag}`
        label = tag
        tone = 'income'
      }

      pushBucket(map, key, label, tone, value)
    }
  } else if (type === 'loan') {
    // Group period installments by loan type (label: Hipoteca, Tasa 0, …)
    for (const item of list) {
      const value = amountOf(item)
      if (value <= 0) continue
      const typeLabel = String(item.label || '').trim() || t('charts.ungrouped')
      pushBucket(
        map,
        `loan:${typeLabel}`,
        typeLabel,
        loanToneFor(item, typeLabel),
        value,
      )
    }
  }

  const segments = [...map.values()]
    .map((s) => ({ ...s, value: Math.round(s.value * 100) / 100 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)

  const total = segments.reduce((sum, s) => sum + s.value, 0)
  return {
    segments: segments.map((s) => ({
      ...s,
      pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
    })),
    total: Math.round(total * 100) / 100,
  }
}

/** Outstanding balance — one segment per loan, detail-style labels. */
export function buildLoanBalanceSegments(items, { currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const list = Array.isArray(items) ? items : []
  const segments = []

  for (const item of list) {
    if (item.saldo_pendiente == null) continue
    const value = amountForCurrencyTab(item, currencyTab, {
      field: 'saldo_pendiente',
      crcField: 'saldo_pendiente_crc',
    })
    if (value <= 0) continue
    const label = loanDetailLabel(item)
    segments.push({
      key: loanRowKey(item, 'b'),
      label,
      tone: loanToneFor(item, label),
      value: Math.round(value * 100) / 100,
    })
  }

  segments.sort((a, b) => b.value - a.value)
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  return {
    segments: segments.map((s) => ({
      ...s,
      pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
    })),
    total: Math.round(total * 100) / 100,
  }
}

/**
 * Credit vs remaining for one loan (progress bar metrics).
 * @returns {null | { label, balance, credit, paid, paidPct, currency, tone }}
 */
export function loanProgressForItem(item, { currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  if (!item) return null

  const balance = amountForCurrencyTab(item, currencyTab, {
    field: 'saldo_pendiente',
    crcField: 'saldo_pendiente_crc',
  })
  let credit = amountForCurrencyTab(item, currencyTab, {
    field: 'monto_credito',
    crcField: 'monto_credito_crc',
  })
  if (credit <= 0 && balance > 0) {
    // Fallback: treat remaining as full credit so the bar still renders
    credit = balance
  }
  if (credit <= 0 && balance <= 0) return null

  const remaining = Math.max(0, Math.round((balance || 0) * 100) / 100)
  const creditSafe = Math.max(remaining, Math.round(credit * 100) / 100)
  const paid = Math.round(Math.max(0, creditSafe - remaining) * 100) / 100
  const paidPct = creditSafe > 0
    ? Math.min(100, Math.round((paid / creditSafe) * 1000) / 10)
    : 0
  const label = loanDetailLabel(item)

  return {
    label,
    balance: remaining,
    credit: creditSafe,
    paid,
    paidPct,
    currency: displayCurrencyForTab(currencyTab),
    tone: loanToneFor(item, label),
  }
}

/**
 * Loan progress chart: donut by remaining balance; rows show paid-of-credit progress.
 */
export function buildLoanProgressChartSegments(items, { currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const list = Array.isArray(items) ? items : []
  const segments = []

  for (const item of list) {
    const metrics = loanProgressForItem(item, { currencyTab })
    if (!metrics) continue
    segments.push({
      key: loanRowKey(item, 'p'),
      label: metrics.label,
      tone: metrics.tone,
      value: metrics.balance,
      paid: metrics.paid,
      credit: metrics.credit,
      paidPct: metrics.paidPct,
      itemIndex: item._originalIndex ?? list.indexOf(item),
    })
  }

  segments.sort((a, b) => b.value - a.value)
  const total = Math.round(segments.reduce((sum, s) => sum + s.value, 0) * 100) / 100
  return {
    segments: segments.map((s) => ({
      ...s,
      pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
    })),
    total,
  }
}

/**
 * Loan rows: original credit vs remaining balance (progress bar).
 * Sorted by outstanding balance desc.
 */
export function buildLoanProgressRows(items, { currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const { segments, total } = buildLoanProgressChartSegments(items, { currencyTab })
  return {
    rows: segments.map((s) => ({
      key: s.key,
      label: s.label,
      tone: s.tone,
      balance: s.value,
      paid: s.paid,
      credit: s.credit,
      paidPct: s.paidPct,
    })),
    total,
  }
}

/** Group period amounts by account (`cuenta`). */
export function buildAccountSegments(
  items,
  { t, currencyTab = CURRENCY_FILTER_TOTAL, toneFor } = {},
) {
  const list = Array.isArray(items) ? items : []
  const map = new Map()
  const resolveTone =
    typeof toneFor === 'function' ? toneFor : () => toneFor || 'neutral'

  for (const item of list) {
    const value = amountForCurrencyTab(item, currencyTab)
    if (value <= 0) continue
    const raw = String(item.cuenta || '').trim()
    const account = raw ? formatAccountName(raw, t) : t('charts.ungrouped')
    pushBucket(map, `a:${raw || '—'}`, account, resolveTone(item), value)
  }

  return finalizeSegments(map)
}

/** @deprecated Prefer buildAccountSegments — kept for call-site clarity. */
export function buildIncomeAccountSegments(items, opts = {}) {
  return buildAccountSegments(items, { ...opts, toneFor: 'income' })
}

/** @deprecated Prefer buildAccountSegments — kept for call-site clarity. */
export function buildLoanAccountSegments(items, opts = {}) {
  return buildAccountSegments(items, {
    ...opts,
    toneFor: (item) => loanToneFor(item, item?.label),
  })
}

export function buildExpenseAccountSegments(items, opts = {}) {
  return buildAccountSegments(items, { ...opts, toneFor: 'must' })
}

function finalizeSegments(map) {
  const segments = [...map.values()]
    .map((s) => ({ ...s, value: Math.round(s.value * 100) / 100 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)

  const total = segments.reduce((sum, s) => sum + s.value, 0)
  return {
    segments: segments.map((s) => ({
      ...s,
      pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
    })),
    total: Math.round(total * 100) / 100,
  }
}

/**
 * @deprecated Prefer showing all segments — do not fold into “Other”.
 * Kept as identity helper for any leftover callers.
 */
export function capChartSegments(result) {
  const segments = Array.isArray(result?.segments) ? result.segments : []
  const total = Number(result?.total) || 0
  return { segments, total: Math.round(total * 100) / 100 }
}

/** Expense secondary: category groups. */
export function buildExpenseCategorySegments(items, { t, te, currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const list = Array.isArray(items) ? items : []
  const map = new Map()

  for (const item of list) {
    const value = amountForCurrencyTab(item, currencyTab)
    if (value <= 0) continue
    const meta = resolveCategoryMeta(item.categoria)
    const groupKey = categoryGroupLabelKey(meta.group)
    const label = te?.(groupKey) ? t(groupKey) : meta.group
    pushBucket(map, `g:${meta.group}`, label, meta.group, value)
  }

  const segments = [...map.values()]
    .map((s) => ({ ...s, value: Math.round(s.value * 100) / 100 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)

  const total = segments.reduce((sum, s) => sum + s.value, 0)
  return {
    segments: segments.map((s) => ({
      ...s,
      pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
    })),
    total: Math.round(total * 100) / 100,
  }
}
