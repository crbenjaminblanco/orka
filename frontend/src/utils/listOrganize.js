import { getDateKey, formatDateHeader, roundMoney } from '@/utils/format'
import { resolveCategoryMeta, categoryGroupLabelKey, categoryLabelKey } from '@/utils/expenseTaxonomy'
import { isExpensePriority, resolveTransactionTitle } from '@/utils/transactionTitle'
import { formatAccountName } from '@/utils/accounts'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import { amountForCurrencyTab } from '@/utils/tabCharts'

export const SORT_KEYS = {
  expense: ['date', 'amount', 'name', 'priority'],
  income: ['date', 'amount', 'name'],
  loan: ['date', 'amount', 'balance', 'rate', 'name', 'progress'],
}

export const GROUP_KEYS = {
  expense: ['none', 'date', 'account', 'label', 'category', 'priority'],
  income: ['none', 'date', 'account', 'label'],
  loan: ['none', 'date', 'account', 'label', 'rate'],
}

const PRIORITY_ORDER = { must: 0, need: 1, want: 2 }

function rateBucket(rate) {
  const n = Number(rate) || 0
  if (n <= 0) return { key: 'rate-0', order: 0 }
  if (n < 12) return { key: 'rate-low', order: 1 }
  if (n < 20) return { key: 'rate-mid', order: 2 }
  return { key: 'rate-high', order: 3 }
}

function itemName(item, type) {
  return String(resolveTransactionTitle(item, type) || '').toLowerCase()
}

function listDate(item, byPayDate) {
  if (byPayDate) return item?.fecha_pago || item?.fecha_emision || ''
  return item?.fecha_emision || item?.fecha_pago || ''
}

export function isScheduledPayItem(item) {
  return Array.isArray(item?.dias_pago) && item.dias_pago.length >= 2
}

function mergeScheduledPayGroup(group) {
  const first = group[0]
  const pay = first.fecha_pago || first.fecha_emision
  const merged = {
    ...first,
    fecha_emision: pay,
    fecha_pago: pay,
    monto: roundMoney(group.reduce((sum, item) => sum + (Number(item.monto) || 0), 0)),
    monto_dia: first.monto_dia != null ? first.monto_dia : first.monto,
    dias_laborales_count: group.length,
    _collapsedPay: true,
  }
  const crc = group.map((item) => item.monto_crc)
  if (crc.every((value) => value != null)) {
    merged.monto_crc = roundMoney(crc.reduce((sum, value) => sum + Number(value), 0))
  }
  return merged
}

/** Group workday lines (Erika) into one cargo per scheduled payday. */
export function collapseScheduledPayItems(items) {
  const buckets = new Map()
  const sequence = []

  for (const item of items) {
    if (!isScheduledPayItem(item)) {
      sequence.push(item)
      continue
    }
    const payKey = getDateKey(item.fecha_pago || item.fecha_emision)
    const key = `${item._originalIndex ?? item.nota ?? 'x'}:${payKey}`
    if (!buckets.has(key)) {
      buckets.set(key, [])
      sequence.push({ __bucket: key })
    }
    buckets.get(key).push(item)
  }

  return sequence.flatMap((entry) => {
    if (!entry?.__bucket) return [entry]
    const group = buckets.get(entry.__bucket) || []
    if (group.length <= 1) return group
    return [mergeScheduledPayGroup(group)]
  })
}

function compareItems(a, b, sortKey, type, dir, currencyTab, byPayDate) {
  const sign = dir === 'asc' ? 1 : -1
  let cmp = 0

  switch (sortKey) {
    case 'amount':
      cmp =
        amountForCurrencyTab(a, currencyTab) - amountForCurrencyTab(b, currencyTab)
      break
    case 'balance':
      cmp =
        amountForCurrencyTab(a, currencyTab, {
          field: 'saldo_pendiente',
          crcField: 'saldo_pendiente_crc',
        }) -
        amountForCurrencyTab(b, currencyTab, {
          field: 'saldo_pendiente',
          crcField: 'saldo_pendiente_crc',
        })
      break
    case 'rate':
      cmp = (Number(a.porcentaje_interes_anual) || 0) - (Number(b.porcentaje_interes_anual) || 0)
      break
    case 'progress': {
      const pa = Number(a.cuota_numero) || 0
      const pb = Number(b.cuota_numero) || 0
      const ta = Number(a.cuotas_totales) || 1
      const tb = Number(b.cuotas_totales) || 1
      cmp = pa / ta - pb / tb
      break
    }
    case 'priority': {
      const oa = PRIORITY_ORDER[a.prioridad] ?? 99
      const ob = PRIORITY_ORDER[b.prioridad] ?? 99
      cmp = oa - ob
      break
    }
    case 'name':
      cmp = itemName(a, type).localeCompare(itemName(b, type), 'es')
      break
    case 'date':
    default: {
      const da = getDateKey(listDate(a, byPayDate)) || ''
      const db = getDateKey(listDate(b, byPayDate)) || ''
      cmp = da.localeCompare(db)
      break
    }
  }

  if (cmp !== 0) return cmp * sign
  return itemName(a, type).localeCompare(itemName(b, type), 'es') * sign
}

function groupMeta(item, groupKey, type, t, te, byPayDate) {
  switch (groupKey) {
    case 'none':
      return {
        key: 'none',
        header: '',
        order: 0,
        numeric: true,
        flat: true,
      }
    case 'account': {
      const name = formatAccountName(item.cuenta, t)
      return { key: `account:${item.cuenta || '—'}`, header: name, order: name.toLowerCase() }
    }
    case 'label': {
      const label = String(item.label || '').trim()
      if (!label) {
        return { key: 'label:none', header: t('list.ungrouped'), order: 'zzz' }
      }
      return { key: `label:${label}`, header: label, order: label.toLowerCase() }
    }
    case 'category': {
      const meta = resolveCategoryMeta(item.categoria)
      const groupKeyI18n = categoryGroupLabelKey(meta.group)
      const itemKey = categoryLabelKey(meta.key)
      const group = te(groupKeyI18n) ? t(groupKeyI18n) : meta.group
      const itemLabel = te(itemKey) ? t(itemKey) : meta.raw || item.categoria || t('list.ungrouped')
      const header = `${group} · ${itemLabel}`
      return { key: `cat:${meta.group}:${meta.key}`, header, order: header.toLowerCase() }
    }
    case 'priority': {
      if (!isExpensePriority(item.prioridad)) {
        return { key: 'priority:none', header: t('list.ungrouped'), order: 99, numeric: true }
      }
      return {
        key: `priority:${item.prioridad}`,
        header: t(`transaction.priority.${item.prioridad}`),
        order: PRIORITY_ORDER[item.prioridad] ?? 9,
        numeric: true,
      }
    }
    case 'rate': {
      const bucket = rateBucket(item.porcentaje_interes_anual)
      return {
        key: bucket.key,
        header: t(`list.rateBuckets.${bucket.key.replace('rate-', '')}`),
        order: bucket.order,
        numeric: true,
      }
    }
    case 'date':
    default: {
      const key = getDateKey(listDate(item, byPayDate)) || 'unknown'
      return {
        key: `date:${key}`,
        header: formatDateHeader(`${key}T00:00:00`),
        order: key,
        byDate: true,
      }
    }
  }
}

/**
 * Sort + group list items for expense / income / loan tabs.
 */
export function organizeItems(
  items,
  {
    type,
    sortKey = 'date',
    sortDir = 'desc',
    groupKey = 'date',
    currencyTab = CURRENCY_FILTER_TOTAL,
    byPayDate = false,
    t,
    te,
  },
) {
  const source = Array.isArray(items) ? items : []
  const list = byPayDate ? collapseScheduledPayItems(source) : [...source]
  list.sort((a, b) => compareItems(a, b, sortKey, type, sortDir, currencyTab, byPayDate))

  // Sorting by rate/amount/etc. is invisible while still bucketed by day —
  // flatten so the chosen sort applies across the whole list.
  const effectiveGroupKey =
    sortKey !== 'date' && groupKey === 'date' ? 'none' : groupKey

  const groups = new Map()
  for (const item of list) {
    const meta = groupMeta(item, effectiveGroupKey, type, t, te, byPayDate)
    if (!groups.has(meta.key)) {
      groups.set(meta.key, {
        key: meta.key,
        header: meta.header,
        order: meta.order,
        byDate: Boolean(meta.byDate),
        numeric: Boolean(meta.numeric),
        flat: Boolean(meta.flat),
        entries: [],
      })
    }
    groups.get(meta.key).entries.push(item)
  }

  const dirSign = sortDir === 'asc' ? 1 : -1

  return [...groups.values()].sort((a, b) => {
    if (a.numeric || b.numeric) {
      return (Number(a.order) - Number(b.order)) * dirSign
    }
    if (a.byDate || b.byDate) {
      return String(a.order).localeCompare(String(b.order)) * dirSign
    }
    return String(a.order).localeCompare(String(b.order), 'es')
  })
}
