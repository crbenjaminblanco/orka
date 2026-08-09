/** Expense priority buckets for lists and future charts. */

export const EXPENSE_PRIORITIES = ['must', 'need', 'want']

export function isExpensePriority(value) {
  return EXPENSE_PRIORITIES.includes(value)
}

function isShortNote(nota) {
  if (!nota) return false
  if (nota.length > 40) return false
  return nota.split(/\s+/).filter(Boolean).length <= 6
}

/**
 * Human title for an expense row.
 * Prefer a short note (iCloud, Luz); label is the grouping tag (Apple Store, Avalon).
 */
export function resolveExpenseTitle(item) {
  const nota = String(item?.nota || '').trim()
  const label = String(item?.label || '').trim()
  const categoria = String(item?.categoria || '').trim()

  if (nota && isShortNote(nota)) return nota
  if (label && label !== categoria) return label
  if (nota) return nota
  return label || categoria || '—'
}

/** Loan title: product label first, then clean origin. */
export function resolveLoanTitle(item) {
  const label = String(item?.label || '').trim()
  const origen = String(item?.origen || '').trim()
  if (label) return label
  if (origen) return origen
  return item?.categoria || '—'
}

export function resolveTransactionTitle(item, type = 'expense') {
  if (type === 'loan') return resolveLoanTitle(item)
  if (type === 'expense') return resolveExpenseTitle(item)
  return item?.categoria || item?.label || '—'
}
