/**
 * Money helpers for Orka (CRC / USD and other fiat).
 * Always round monetary results to 2 decimal places after math.
 */

export function roundMoney(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100) / 100
}

/** Coerce to a finite money number or null. */
export function toMoney(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return roundMoney(n)
}

export function addMoney(...values) {
  return roundMoney(values.reduce((sum, v) => sum + (Number(v) || 0), 0))
}

export function subMoney(a, b) {
  return roundMoney((Number(a) || 0) - (Number(b) || 0))
}

export function mulMoney(a, b) {
  return roundMoney((Number(a) || 0) * (Number(b) || 0))
}
