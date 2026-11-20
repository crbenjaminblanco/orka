import { roundMoney } from './money.js'
import { parseLocalDate } from './dateFilter.js'
import { nextAccountDate } from './accounts.js'
import { resolvePayDayForMonth } from './salary.js'

/**
 * Enrich loans with computed cuota_numero, saldo_pendiente and fecha_fin.
 * Persisted fields: origen, monto_credito, cuotas_totales, fecha_inicio, etc.
 *
 * `fecha_inicio` = mes del **primer pago** (no del corte).
 * `fecha_fin` = fecha del **último pago**.
 * `auto_pago` = true por defecto:
 * - `cuota_numero` / saldo = cuotas cuya **fecha de pago** ya pasó
 * - `fecha_ultima_cuota` = último **cargo** (corte) ya emitido, aunque se pague el mes siguiente
 * - `fecha_limite_ultima` = vencimiento oficial de ese cargo (Promerica: 3 del mes siguiente)
 * Promerica: corte el 19, pago el 1. Inicio junio → pagos 1 jun … 1 nov (6 cuotas).
 * Si es false, cuota/saldo usan `referenceDate` y `fecha_ultima_cuota` el valor persistido.
 */

function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }
  const local = parseLocalDate(value)
  if (local) return local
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

function dateOnMonth(year, monthIndex, dayOfMonth) {
  const cursor = new Date(year, monthIndex, 1)
  const y = cursor.getFullYear()
  const m = cursor.getMonth() + 1
  const day = resolvePayDayForMonth(y, m, dayOfMonth)
  return new Date(y, cursor.getMonth(), day)
}

/** Missing `auto_pago` counts as true. */
export function isAutoPago(loan) {
  return loan?.auto_pago !== false
}

function loanChargePayDays(loan) {
  const start = parseDate(loan.fecha_inicio)
  if (!start) return null
  const emission = parseDate(loan.fecha_emision) || start
  const paySource = parseDate(loan.fecha_pago)
  const dueSource = parseDate(loan.fecha_limite)
  const chargeDay = emission.getDate()
  const payDay = paySource ? paySource.getDate() : chargeDay
  return {
    start,
    chargeDay,
    payDay,
    dueDay: dueSource ? dueSource.getDate() : payDay,
  }
}

/** Charge (corte) that produces cash `pay` on `payDay`. */
function chargeForPayDate(pay, chargeDay, payDay) {
  const sameMonthCharge = dateOnMonth(pay.getFullYear(), pay.getMonth(), chargeDay)
  const payFromSame = nextAccountDate(sameMonthCharge, payDay)
  if (
    payFromSame &&
    toDateOnly(payFromSame) === toDateOnly(pay) &&
    toDateOnly(sameMonthCharge) <= toDateOnly(pay)
  ) {
    return sameMonthCharge
  }
  return dateOnMonth(pay.getFullYear(), pay.getMonth() - 1, chargeDay)
}

/** Charge (corte), cash pay, and official due for 1-based installment `n`. */
export function installmentChargePay(loan, n) {
  const days = loanChargePayDays(loan)
  if (!days || n < 1) return null
  const pay = dateOnMonth(
    days.start.getFullYear(),
    days.start.getMonth() + (n - 1),
    days.payDay,
  )
  const charge = chargeForPayDate(pay, days.chargeDay, days.payDay)
  const due = nextAccountDate(charge, days.dueDay) || pay
  return { charge, pay, due }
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

/**
 * Whether an installment is still due on `when` (ISO or Date).
 * Inclusive from the first charge through the last pay date.
 */
export function isInstallmentDueOnDate(item, when) {
  const total = Number(item?.cuotas_totales)
  if (!Number.isFinite(total) || total <= 0) return true

  const date = when instanceof Date ? when : parseDate(when)
  if (!date) return true

  const first = installmentChargePay(item, 1)
  const last = installmentChargePay(item, total)
  if (!first || !last) return true

  const key = toDateOnly(date)
  return key >= toDateOnly(first.charge) && key <= toDateOnly(last.pay)
}

/**
 * Cuotas already paid as of `asOf` (pay date on or before today).
 * A Promerica corte on the 19th that is paid the 1st of next month does not
 * increment progress until that pay day.
 */
export function computePaidCuotaNumero(loan, asOf = new Date()) {
  const start = parseDate(loan.fecha_inicio)
  const total = Number(loan.cuotas_totales)
  const ref = parseDate(asOf)
  if (!start || !ref || !Number.isFinite(total) || total <= 0) return null
  if (monthsBetween(start, ref) < 0) return null

  const refKey = toDateOnly(ref)
  let paid = 0
  for (let n = 1; n <= total; n += 1) {
    const dates = installmentChargePay(loan, n)
    if (!dates) break
    if (toDateOnly(dates.pay) <= refKey) paid = n
    else break
  }
  return paid
}

function lastMatchingInstallment(loan, asOf, field) {
  const start = parseDate(loan.fecha_inicio)
  const total = Number(loan.cuotas_totales)
  const ref = parseDate(asOf)
  if (!start || !ref || !Number.isFinite(total) || total <= 0) return null
  if (monthsBetween(start, ref) < 0) return null

  const refKey = toDateOnly(ref)
  let last = null
  for (let n = 1; n <= total; n += 1) {
    const dates = installmentChargePay(loan, n)
    if (!dates) break
    const point = dates[field] || dates.charge
    if (toDateOnly(point) <= refKey) last = { n, ...dates }
    else break
  }
  return last
}

/** Last posted charge number (corte already on the statement). */
export function computePostedCuotaNumero(loan, asOf = new Date()) {
  return lastMatchingInstallment(loan, asOf, 'charge')?.n ?? null
}

/**
 * Last posted charge (corte / emisión) on or before `asOf`.
 * Promerica: cargo el 19, se paga el 1 del mes siguiente — the 19 still counts.
 */
export function computeFechaUltimaCuota(loan, asOf = new Date()) {
  const last = lastMatchingInstallment(loan, asOf, 'charge')
  return last ? toDateOnly(last.charge) : null
}

/** Official due date of the last posted charge. */
export function computeFechaLimiteUltima(loan, asOf = new Date()) {
  const last = lastMatchingInstallment(loan, asOf, 'charge')
  if (!last) return null
  return toDateOnly(last.due || last.pay)
}

/**
 * Date of the last scheduled payment.
 * Promerica 6 months starting June: last pay 1 Nov.
 */
export function computeFechaFin(loan) {
  const total = Number(loan.cuotas_totales)
  if (!Number.isFinite(total) || total <= 0) return null
  const last = installmentChargePay(loan, total)
  if (last) return toDateOnly(last.pay)

  const start = parseDate(loan.fecha_inicio)
  if (!start) return null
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
  const auto_pago = isAutoPago(loan)
  const asOf = auto_pago ? new Date() : referenceDate
  const cuota_numero = auto_pago
    ? computePaidCuotaNumero(loan, asOf)
    : computeCuotaNumero(loan, asOf)
  const saldo_pendiente = computeSaldoPendiente(loan, cuota_numero)
  const interes_cuota = computeInteresCuota(loan, cuota_numero)
  const fecha_fin = computeFechaFin(loan)
  const next = { ...loan, auto_pago }
  if (cuota_numero != null) next.cuota_numero = cuota_numero
  else delete next.cuota_numero
  if (saldo_pendiente != null) next.saldo_pendiente = saldo_pendiente
  else delete next.saldo_pendiente
  if (interes_cuota != null) next.interes_cuota = interes_cuota
  else delete next.interes_cuota
  if (fecha_fin != null) next.fecha_fin = fecha_fin
  else delete next.fecha_fin
  // Pagado antes de tiempo: desde la cancelación no se debe nada.
  if (loan.fecha_cancelacion && String(loan.fecha_cancelacion).slice(0, 10) <= toDateOnly(new Date())) {
    next.cancelado = true
    next.saldo_pendiente = 0
    next.fecha_fin = String(loan.fecha_cancelacion).slice(0, 10)
    delete next.interes_cuota
  }
  if (auto_pago) {
    const fecha_ultima_cuota = computeFechaUltimaCuota(loan, asOf)
    const fecha_limite_ultima = computeFechaLimiteUltima(loan, asOf)
    if (fecha_ultima_cuota) next.fecha_ultima_cuota = fecha_ultima_cuota
    else delete next.fecha_ultima_cuota
    if (fecha_limite_ultima) next.fecha_limite_ultima = fecha_limite_ultima
    else delete next.fecha_limite_ultima
  }
  return next
}

export function enrichLoans(loans, referenceDate = new Date()) {
  return (loans || []).map((loan) => enrichLoan(loan, referenceDate))
}
