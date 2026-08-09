import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import {
  categoryGroupLabelKey,
  resolveCategoryMeta,
} from '@/utils/expenseTaxonomy'
import { toCrc } from '@/composables/useFxRate'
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

/**
 * Amount for currency filter.
 * @param {string} currencyTab
 */
export function amountForCurrencyTab(item, currencyTab = CURRENCY_FILTER_TOTAL, opts = {}) {
  if (!currencyTab || currencyTab === CURRENCY_FILTER_TOTAL) return amountInCrc(item, opts)
  if (item?.tipo_moneda !== currencyTab) return 0
  const field = opts.field || 'monto'
  return Number(item?.[field]) || 0
}

export function displayCurrencyForTab(currencyTab = CURRENCY_FILTER_TOTAL) {
  return !currencyTab || currencyTab === CURRENCY_FILTER_TOTAL ? 'CRC' : currencyTab
}

function pushBucket(map, key, label, tone, value) {
  if (!map.has(key)) map.set(key, { key, label, tone, value: 0 })
  map.get(key).value += value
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
    for (const item of list) {
      const value = amountOf(item)
      if (value <= 0) continue
      const label = String(item.label || resolveLoanTitle(item) || '—').trim()
      let tone = 'loan'
      const lower = label.toLowerCase()
      if (lower.includes('hipoteca')) tone = 'mortgage'
      else if (lower.includes('tasa 0') || Number(item.porcentaje_interes_anual) <= 0) tone = 'zero'
      else if (lower.includes('extra')) tone = 'extra'
      pushBucket(map, `l:${label}`, label, tone, value)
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

/** Secondary loan chart: outstanding balance by product (when available). */
export function buildLoanBalanceSegments(items, { t, currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const list = Array.isArray(items) ? items : []
  const map = new Map()

  for (const item of list) {
    if (item.saldo_pendiente == null) continue
    const value = amountForCurrencyTab(item, currencyTab, {
      field: 'saldo_pendiente',
      crcField: 'saldo_pendiente_crc',
    })
    if (value <= 0) continue
    const label = String(item.label || resolveLoanTitle(item) || '—').trim()
    let tone = 'loan'
    const lower = label.toLowerCase()
    if (lower.includes('hipoteca')) tone = 'mortgage'
    else if (lower.includes('tasa 0') || Number(item.porcentaje_interes_anual) <= 0) tone = 'zero'
    else if (lower.includes('extra')) tone = 'extra'
    pushBucket(map, `b:${label}`, label, tone, value)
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

/** Income secondary: by account. */
export function buildIncomeAccountSegments(items, { t, currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const list = Array.isArray(items) ? items : []
  const map = new Map()

  for (const item of list) {
    const value = amountForCurrencyTab(item, currencyTab)
    if (value <= 0) continue
    const account = String(item.cuenta || '').trim() || t('charts.ungrouped')
    pushBucket(map, `a:${account}`, account, 'income', value)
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
