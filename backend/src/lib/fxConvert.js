import { mulMoney, roundMoney } from './money.js'

/**
 * Convert amount to CRC using BCCR venta (USD→CRC spending rate).
 * @returns {number|null}
 */
export function toCrc(amount, currency, fx) {
  const n = Number(amount) || 0
  if (!currency || currency === 'CRC') return roundMoney(n)
  if (currency === 'USD' && fx?.venta) return mulMoney(n, fx.venta)
  return null
}

/** Attach monto_crc / saldo_pendiente_crc / interes_cuota_crc on non-CRC rows. */
export function enrichItemWithCrc(item, fx) {
  if (!item || !fx?.venta) return item
  if (item.tipo_moneda === 'CRC') return item

  const out = { ...item }
  const montoCrc = toCrc(item.monto, item.tipo_moneda, fx)
  if (montoCrc != null) out.monto_crc = montoCrc

  if (item.saldo_pendiente != null) {
    const saldoCrc = toCrc(item.saldo_pendiente, item.tipo_moneda, fx)
    if (saldoCrc != null) out.saldo_pendiente_crc = saldoCrc
  }

  if (item.monto_credito != null) {
    const creditoCrc = toCrc(item.monto_credito, item.tipo_moneda, fx)
    if (creditoCrc != null) out.monto_credito_crc = creditoCrc
  }

  if (item.interes_cuota != null) {
    const interesCrc = toCrc(item.interes_cuota, item.tipo_moneda, fx)
    if (interesCrc != null) out.interes_cuota_crc = interesCrc
  }

  return out
}

export function enrichItemsWithCrc(items, fx) {
  if (!fx?.venta || !Array.isArray(items)) return items || []
  return items.map((item) => enrichItemWithCrc(item, fx))
}

/**
 * Sum native balanceByCurrency into a single CRC breakdown using venta.
 */
export function buildCombinedCrcBalance(balanceByCurrency, fx) {
  if (!fx?.venta) return null

  let income = 0
  let expense = 0
  let loan = 0

  for (const [code, entry] of Object.entries(balanceByCurrency || {})) {
    const b = entry?.breakdown || {}
    income += toCrc(b.income, code, fx) ?? 0
    expense += toCrc(b.expense, code, fx) ?? 0
    loan += toCrc(b.loan, code, fx) ?? 0
  }

  income = roundMoney(income)
  expense = roundMoney(expense)
  loan = roundMoney(loan)

  return {
    total: roundMoney(income - expense - loan),
    breakdown: { income, expense, loan },
    currency: 'CRC',
    rate: {
      venta: fx.venta,
      compra: fx.compra,
      fecha: fx.fecha,
      source: fx.source,
      provider: fx.provider,
    },
  }
}
