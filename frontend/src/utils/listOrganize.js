import { getDateKey, formatDateHeader, groupByDate } from '@/utils/format'
import { resolveCategoryMeta, categoryGroupLabelKey, categoryLabelKey } from '@/utils/expenseTaxonomy'
import { isExpensePriority, resolveTransactionTitle } from '@/utils/transactionTitle'
import { formatAccountName } from '@/utils/accounts'

export const SORT_KEYS = {
  expense: ['date', 'amount', 'name', 'priority'],
  income: ['date', 'amount', 'name'],
  loan: ['date', 'amount', 'balance', 'rate', 'name', 'progress'],
}

export const GROUP_KEYS = {
  expense: ['date', 'account', 'label', 'category', 'priority'],
  income: ['date', 'account', 'label'],
  loan: ['date', 'account', 'label', 'rate'],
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

function compareItems(a, b, sortKey, type, dir) {
  const sign = dir === 'asc' ? 1 : -1
  let cmp = 0

  switch (sortKey) {
    case 'amount':
      cmp = (Number(a.monto) || 0) - (Number(b.monto) || 0)
      break
    case 'balance':
      cmp = (Number(a.saldo_pendiente) || 0) - (Number(b.saldo_pendiente) || 0)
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
      const da = getDateKey(a.fecha_emision) || ''
      const db = getDateKey(b.fecha_emision) || ''
      cmp = da.localeCompare(db)
      break
    }
  }

  if (cmp !== 0) return cmp * sign
  return itemName(a, type).localeCompare(itemName(b, type), 'es')
}

function groupMeta(item, groupKey, type, t, te) {
  switch (groupKey) {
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
        return { key: 'priority:none', header: t('list.ungrouped'), order: '9' }
      }
      return {
        key: `priority:${item.prioridad}`,
        header: t(`transaction.priority.${item.prioridad}`),
        order: String(PRIORITY_ORDER[item.prioridad] ?? 9),
      }
    }
    case 'rate': {
      const bucket = rateBucket(item.porcentaje_interes_anual)
      return {
        key: bucket.key,
        header: t(`list.rateBuckets.${bucket.key.replace('rate-', '')}`),
        order: String(bucket.order),
      }
    }
    case 'date':
    default: {
      const key = getDateKey(item.fecha_emision) || 'unknown'
      return {
        key: `date:${key}`,
        header: formatDateHeader(`${key}T00:00:00`),
        order: key,
        dateDesc: true,
      }
    }
  }
}

/**
 * Sort + group list items for expense / income / loan tabs.
 */
export function organizeItems(items, { type, sortKey = 'date', sortDir = 'desc', groupKey = 'date', t, te }) {
  const list = Array.isArray(items) ? [...items] : []
  list.sort((a, b) => compareItems(a, b, sortKey, type, sortDir))

  if (groupKey === 'date' && sortKey === 'date') {
    // Preserve chronological group headers when sorting by date.
    return groupByDate(list)
  }

  const groups = new Map()
  for (const item of list) {
    const meta = groupMeta(item, groupKey, type, t, te)
    if (!groups.has(meta.key)) {
      groups.set(meta.key, { key: meta.key, header: meta.header, order: meta.order, dateDesc: meta.dateDesc, entries: [] })
    }
    groups.get(meta.key).entries.push(item)
  }

  return [...groups.values()].sort((a, b) => {
    if (a.dateDesc || b.dateDesc) return String(b.order).localeCompare(String(a.order))
    return String(a.order).localeCompare(String(b.order), 'es')
  })
}
