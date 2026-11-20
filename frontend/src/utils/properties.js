import { isMortgageLoan } from '@/utils/tabCharts'

export const PROPERTY_USO_ALQUILER = 'alquiler'
export const PROPERTY_USO_VIVIENDA = 'vivienda'

export const PROPERTY_SCOPE = Object.freeze({
  ALL: 'all',
  PERSONAL: 'personal',
  INVESTMENT: 'investment',
})

export const LOAN_SCOPE = Object.freeze({
  ALL: 'all',
  MORTGAGE: 'mortgage',
  OTHER: 'other',
})

/** @param {Array<{ id?: string, uso?: string }>} propiedades */
export function buildPropiedadMap(propiedades) {
  const map = new Map()
  for (const row of propiedades || []) {
    const id = String(row?.id || '').trim()
    if (!id) continue
    map.set(id, {
      id,
      nombre: String(row?.nombre || id).trim(),
      uso: String(row?.uso || '').trim().toLowerCase(),
    })
  }
  return map
}

export function itemPropiedadId(item) {
  const id = item?.propiedad
  if (id == null || id === '') return null
  return String(id).trim() || null
}

export function filterByPropiedadId(items, propiedadId) {
  const id = String(propiedadId || '').trim()
  if (!id) return []
  return (Array.isArray(items) ? items : []).filter((item) => itemPropiedadId(item) === id)
}

/** True when item is tied to a rental investment property. */
export function isInvestmentItem(item, propiedadMap) {
  const id = itemPropiedadId(item)
  if (!id) return false
  const meta = propiedadMap?.get?.(id) || propiedadMap?.[id]
  return meta?.uso === PROPERTY_USO_ALQUILER
}

export function filterByPropertyScope(items, scope, propiedadMap) {
  const list = Array.isArray(items) ? items : []
  if (!scope || scope === PROPERTY_SCOPE.ALL) return list
  if (scope === PROPERTY_SCOPE.INVESTMENT) {
    return list.filter((item) => isInvestmentItem(item, propiedadMap))
  }
  if (scope === PROPERTY_SCOPE.PERSONAL) {
    return list.filter((item) => !isInvestmentItem(item, propiedadMap))
  }
  return list
}

export function filterByLoanScope(items, scope) {
  const list = Array.isArray(items) ? items : []
  if (!scope || scope === LOAN_SCOPE.ALL) return list
  if (scope === LOAN_SCOPE.MORTGAGE) return list.filter(isMortgageLoan)
  if (scope === LOAN_SCOPE.OTHER) return list.filter((item) => !isMortgageLoan(item))
  return list
}

/**
 * Split lists into personal vs investment (alquiler) buckets.
 * @returns {{ personal: { expenses, income, loans }, investment: { expenses, income, loans } }}
 */
export function partitionByInvestment(expenses, income, loans, propiedadMap) {
  const personal = { expenses: [], income: [], loans: [] }
  const investment = { expenses: [], income: [], loans: [] }

  for (const item of expenses || []) {
    ;(isInvestmentItem(item, propiedadMap) ? investment : personal).expenses.push(item)
  }
  for (const item of income || []) {
    ;(isInvestmentItem(item, propiedadMap) ? investment : personal).income.push(item)
  }
  for (const item of loans || []) {
    ;(isInvestmentItem(item, propiedadMap) ? investment : personal).loans.push(item)
  }

  return { personal, investment }
}
