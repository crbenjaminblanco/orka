import { roundMoney } from './money.js'

/**
 * Enrich loans with computed cuota_numero, saldo_pendiente and fecha_fin.
 * Persisted fields: origen, monto_credito, cuotas_totales, fecha_inicio, etc.
 *
 * `fecha_inicio` = mes de la **primera cuota**.
 * `fecha_fin` = fecha de la **última cuota** (inicio + cuotas_totales - 1 meses).
 * `fecha_ultima_cuota` (persistido) = último cargo/pago del estado, si se conoce.
 */

function parseDate(value) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function toDateOnly(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function yearMonthIndex(date) {
  return date.getFullYear() * 12 + date.getMonth()
}

/** Calendar months from start to ref (Jul - May = 2). */
export function monthsBetween(start, ref) {
  return yearMonthIndex(ref) - yearMonthIndex(start)
}

/**
 * Installment number as of referenceDate.
 * - Before fecha_inicio month → null
 * - Start month → 1
 * - n months later → n + 1
 */
export function computeCuotaNumero(loan, referenceDate = new Date()) {
  const start = parseDate(loan.fecha_inicio)
  const total = Number(loan.cuotas_totales)
  if (!start || !Number.isFinite(total) || total <= 0) return null

  const elapsed = monthsBetween(start, referenceDate)
  if (elapsed < 0) return null

  return Math.min(total, elapsed + 1)
}

/** Last scheduled installment date (fecha_inicio + cuotas_totales - 1 months). */
export function computeFechaFin(loan) {
  const start = parseDate(loan.fecha_inicio)
  const total = Number(loan.cuotas_totales)
  if (!start || !Number.isFinite(total) || total <= 0) return null

  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  end.setMonth(end.getMonth() + (total - 1))
  return toDateOnly(end)
}

/**
 * Remaining principal after `paid` installments.
 * Rate 0: monto_credito - paid * monto (or proportional if monto is 0).
 * Rate > 0: French amortization balance.
 */
export function computeSaldoPendiente(loan, cuotaNumero) {
  const principal = Number(loan.monto_credito)
  const total = Number(loan.cuotas_totales)
  const rateAnnual = Number(loan.porcentaje_interes_anual) || 0
  const installment = Number(loan.monto) || 0

  if (!Number.isFinite(principal) || principal < 0) return null
  if (cuotaNumero == null || !Number.isFinite(total) || total <= 0) {
    return principal
  }

  const paid = Math.max(0, Math.min(total, Number(cuotaNumero) || 0))
  if (paid <= 0) return roundMoney(principal)
  if (paid >= total) return 0

  if (rateAnnual === 0) {
    if (installment > 0) {
      return roundMoney(Math.max(0, principal - paid * installment))
    }
    return roundMoney(principal * (1 - paid / total))
  }

  const r = rateAnnual / 100 / 12
  if (r === 0) {
    return roundMoney(Math.max(0, principal - paid * (principal / total)))
  }

  const factor = (1 + r) ** total
  const pmt = (principal * (r * factor)) / (factor - 1)
  const growth = (1 + r) ** paid
  const balance = principal * growth - (pmt * (growth - 1)) / r
  return roundMoney(Math.max(0, balance))
}

/**
 * Interest portion of installment `cuotaNumero` (1-based).
 * French amortization: interest = balance_before × monthly rate.
 * Rate 0 → 0.
 */
export function computeInteresCuota(loan, cuotaNumero) {
  const rateAnnual = Number(loan.porcentaje_interes_anual) || 0
  if (rateAnnual <= 0) return 0

  const n = Number(cuotaNumero)
  if (!Number.isFinite(n) || n <= 0) return null

  const total = Number(loan.cuotas_totales)
  if (Number.isFinite(total) && total > 0 && n > total) return 0

  const balanceBefore = computeSaldoPendiente(loan, n - 1)
  if (balanceBefore == null || balanceBefore <= 0) return 0

  const r = rateAnnual / 100 / 12
  let interest = roundMoney(balanceBefore * r)

  const installment = Number(loan.monto) || 0
  if (installment > 0 && interest > installment) {
    interest = roundMoney(installment)
  }

  return Math.max(0, interest)
}

export function enrichLoan(loan, referenceDate = new Date()) {
  const cuota_numero = computeCuotaNumero(loan, referenceDate)
  const saldo_pendiente = computeSaldoPendiente(loan, cuota_numero)
  const interes_cuota = computeInteresCuota(loan, cuota_numero)
  const fecha_fin = computeFechaFin(loan)
  const next = { ...loan }
  if (cuota_numero != null) next.cuota_numero = cuota_numero
  else delete next.cuota_numero
  if (saldo_pendiente != null) next.saldo_pendiente = saldo_pendiente
  else delete next.saldo_pendiente
  if (interes_cuota != null) next.interes_cuota = interes_cuota
  else delete next.interes_cuota
  if (fecha_fin != null) next.fecha_fin = fecha_fin
  else delete next.fecha_fin
  return next
}

export function enrichLoans(loans, referenceDate = new Date()) {
  return (loans || []).map((loan) => enrichLoan(loan, referenceDate))
}
