/** Account tipo: efectivo | debito | credito */

export function resolveAccountTipo(account) {
  const raw = account?.tipo
  if (raw === 'efectivo' || raw === 'debito' || raw === 'credito') return raw

  // Backward-compatible inference
  if (account?.fecha_corte != null) return 'credito'
  if (account?.nombre === 'Cash' || String(account?.nombre || '').startsWith('Cash ')) {
    return 'efectivo'
  }
  return 'debito'
}

/**
 * Localize account display names. Data keeps "Cash…"; UI shows "Efectivo…" in Spanish.
 * @param {string} name - raw `nombre` or `cuenta`
 * @param {(key: string) => string} t - vue-i18n `t`
 */
export function formatAccountName(name, t) {
  const raw = String(name || '').trim()
  if (!raw) return raw

  const cashLabel = t('accounts.cashName')
  if (raw === 'Cash') return cashLabel
  if (raw.startsWith('Cash ')) return `${cashLabel}${raw.slice(4)}`
  return raw
}

export function isCashAccountName(name) {
  const raw = String(name || '')
  return raw === 'Cash' || raw.startsWith('Cash ')
}
