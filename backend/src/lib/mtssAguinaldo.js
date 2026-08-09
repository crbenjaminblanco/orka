/**
 * Aguinaldo (sector privado) — Ley 2412 y guía MTSS.
 * @see https://www.mtss.go.cr/temas-laborales/aguinaldo/aguinaldo.html
 * @see https://www.mtss.go.cr/temas-laborales/aguinaldo/preguntas_frecuentes.pdf
 *
 * Fórmula oficial: suma de salarios ordinarios y extraordinarios del
 * 1 dic (año anterior) al 30 nov (año en curso), dividido entre 12.
 * Si laboró menos meses: total devengado en el periodo / 12.
 * Sin rebajas de CCSS/renta (salvo pensión alimentaria).
 */

import { roundMoney, mulMoney } from './money.js'
import { env } from '../config/env.js'

export const AGUINALDO_DOCS = {
  law: 'Ley 2412',
  title: 'Aguinaldo en la empresa privada',
  pageUrl: 'https://www.mtss.go.cr/temas-laborales/aguinaldo/aguinaldo.html',
  faqUrl: 'https://www.mtss.go.cr/temas-laborales/aguinaldo/preguntas_frecuentes.pdf',
  calculatorUrl: 'https://www.mtss.go.cr/buscador/Aguinaldo.aspx',
  periodLabel: '1 dic año anterior – 30 nov año en curso',
  paymentDeadlineLabel: 'Dentro de los primeros 20 días de diciembre',
  formula: '(Σ salarios ordinarios y extraordinarios del periodo) / 12',
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

let docsCache = null
let docsInflight = null

function cacheTtlMs() {
  return Number(env.FX_CACHE_TTL_MS) || 60 * 60 * 1000
}

function isFresh(entry) {
  if (!entry?.fetchedAt) return false
  return Date.now() - entry.fetchedAt < cacheTtlMs()
}

/**
 * Probe official MTSS aguinaldo documentation (best-effort).
 * Some environments get HTTP 403; calculation still uses Ley 2412 formula.
 */
export async function fetchMtssAguinaldoDocs(fetchImpl = fetch) {
  if (isFresh(docsCache)) return docsCache.payload
  if (docsInflight) return docsInflight

  docsInflight = (async () => {
    const checkedAt = new Date().toISOString()
    let reachable = false
    let httpStatus = null
    let error = null

    try {
      const response = await fetchImpl(AGUINALDO_DOCS.pageUrl, {
        method: 'GET',
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': BROWSER_UA,
        },
        redirect: 'follow',
      })
      httpStatus = response.status
      reachable = response.ok
      // Drain body so the socket can close cleanly
      await response.text().catch(() => '')
    } catch (e) {
      error = e?.message || String(e)
    }

    const payload = {
      ...AGUINALDO_DOCS,
      source: 'mtss',
      provider: 'mtss.go.cr',
      reachable,
      httpStatus,
      error,
      checkedAt,
      formulaSource: 'Ley 2412 art. 3 · FAQ MTSS',
    }

    docsCache = { fetchedAt: Date.now(), payload }
    return payload
  })()

  try {
    return await docsInflight
  } finally {
    docsInflight = null
  }
}

/**
 * @param {number} monthlyGross - Salario mensual bruto (ordinario + extras + extras/horas)
 * @param {{ monthsWorked?: number }} [opts]
 */
export function calculateAguinaldoFromMonthlyGross(monthlyGross, { monthsWorked = 12 } = {}) {
  const months = Math.min(12, Math.max(0, Number(monthsWorked) || 0))
  const monthly = roundMoney(monthlyGross)
  const totalDevengado = mulMoney(monthly, months)
  const amount = roundMoney(totalDevengado / 12)

  return {
    amount,
    monthlyGross: monthly,
    monthsWorked: months,
    totalDevengado,
    periodLabel: AGUINALDO_DOCS.periodLabel,
    paymentDeadlineLabel: AGUINALDO_DOCS.paymentDeadlineLabel,
    /** Orka carga el ingreso el 31 de diciembre para el flujo anual. */
    loadDateLabel: '31 de diciembre',
    formula: AGUINALDO_DOCS.formula,
    taxExemptNote: 'Sin rebajas CCSS/renta (excepto pensión alimentaria)',
    law: AGUINALDO_DOCS.law,
  }
}
