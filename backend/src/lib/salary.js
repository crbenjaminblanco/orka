import { getItemDate, getMonthsMatchingFilter, matchesPeriod } from './dateFilter.js'
import { roundMoney } from './money.js'
import {
  AGUINALDO_DOCS,
  calculateAguinaldoFromMonthlyGross,
  fetchMtssAguinaldoDocs,
} from './mtssAguinaldo.js'

export function clampPayDay(day, fallback = 1) {
  if (!Number.isFinite(day)) return fallback
  return Math.min(31, Math.max(1, Math.round(day)))
}

export function resolvePayDayForMonth(year, month, dayOfMonth) {
  const maxDay = new Date(year, month, 0).getDate()
  return Math.min(clampPayDay(dayOfMonth), maxDay)
}

const TAX_BRACKETS = [
  { rate: 0.10, min: 929_000, max: 1_363_000 },
  { rate: 0.15, min: 1_363_000, max: 2_392_000 },
  { rate: 0.20, min: 2_392_000, max: 4_783_000 },
]

const TAX_BRACKET_4 = { rate: 0.25, min: 4_783_000 }

export const DEFAULT_SALARY_INPUTS = {
  annualBaseSalary: 28_364_479,
  extraAmount: 30_303.03 + 12_240.94,
  overtime: 0,
  bonus: 0,
  /** Meses del periodo de aguinaldo con salario (1–12). */
  aguinaldoMonthsWorked: 12,
  cajaRate: 0.1067,
  firstFortnightRate: 0.4,
  taxCredit: 4_400,
  firstFortnightPayDay: 14,
  secondFortnightPayDay: 28,
}

function calcBracketTax(total, rate, min, max) {
  if (total <= min) return 0
  if (max != null && total > max) return (max - min) * rate
  return (total - min) * rate
}

function calcBracket4Tax(monthlyBase, rate, min) {
  if (monthlyBase <= min) return 0
  return (monthlyBase - min) * rate
}

export function calculateSalary(rawInputs) {
  const inputs = { ...DEFAULT_SALARY_INPUTS, ...rawInputs }

  const monthlyBase = inputs.annualBaseSalary / 12
  const grossTotal = monthlyBase + (inputs.extraAmount ?? 0) + (inputs.overtime ?? 0) + (inputs.bonus ?? 0)
  const caja = grossTotal * (inputs.cajaRate ?? 0)

  const [rent1, rent2, rent3] = TAX_BRACKETS.map(({ rate, min, max }) =>
    calcBracketTax(grossTotal, rate, min, max),
  )

  const rent4 = calcBracket4Tax(monthlyBase, TAX_BRACKET_4.rate, TAX_BRACKET_4.min)
  const totalDeductions = caja + rent1 + rent2 + rent3 + rent4
  const taxCredit = inputs.taxCredit ?? 0
  const netMonthly = grossTotal - totalDeductions + taxCredit
  const firstFortnight = monthlyBase * (inputs.firstFortnightRate ?? 0.4)
  const secondFortnight = netMonthly - firstFortnight

  const aguinaldoCore = calculateAguinaldoFromMonthlyGross(grossTotal, {
    monthsWorked: inputs.aguinaldoMonthsWorked ?? 12,
  })

  return {
    monthlyBase: roundMoney(monthlyBase),
    grossTotal: roundMoney(grossTotal),
    caja: roundMoney(caja),
    rent1: roundMoney(rent1),
    rent2: roundMoney(rent2),
    rent3: roundMoney(rent3),
    rent4: roundMoney(rent4),
    totalDeductions: roundMoney(totalDeductions),
    taxCredit: roundMoney(taxCredit),
    netMonthly: roundMoney(netMonthly),
    firstFortnight: roundMoney(firstFortnight),
    secondFortnight: roundMoney(secondFortnight),
    aguinaldo: aguinaldoCore.amount,
    aguinaldoDetail: aguinaldoCore,
  }
}

/** Snapshot persisted on `salary.json` for a readable deductions breakdown. */
export function buildSalaryBreakdown(result) {
  return {
    rebajas: {
      caja: result.caja,
      rent1: result.rent1,
      rent2: result.rent2,
      rent3: result.rent3,
      rent4: result.rent4,
      total: result.totalDeductions,
    },
    desglose: {
      monthlyBase: result.monthlyBase,
      grossTotal: result.grossTotal,
      taxCredit: result.taxCredit,
      netMonthly: result.netMonthly,
      firstFortnight: result.firstFortnight,
      secondFortnight: result.secondFortnight,
      aguinaldo: result.aguinaldo,
    },
  }
}

/** Full salary calc + live/cached MTSS docs metadata. */
export async function calculateSalaryWithAguinaldoDocs(rawInputs) {
  const result = calculateSalary(rawInputs)
  const docs = await fetchMtssAguinaldoDocs()
  return {
    ...result,
    aguinaldoDetail: {
      ...result.aguinaldoDetail,
      docs: {
        law: docs.law,
        pageUrl: docs.pageUrl,
        faqUrl: docs.faqUrl,
        calculatorUrl: docs.calculatorUrl,
        reachable: docs.reachable,
        checkedAt: docs.checkedAt,
        formulaSource: docs.formulaSource,
      },
    },
  }
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function payDateForMonth(year, month, dayOfMonth) {
  const day = resolvePayDayForMonth(year, month, dayOfMonth)
  return `${year}-${pad2(month)}-${pad2(day)}T00:00:00`
}

function buildSalaryEntry(params) {
  const iso = payDateForMonth(params.year, params.month, params.payDay)
  return {
    cuenta: 'Cash Colones',
    tipo_moneda: 'CRC',
    monto: params.monto,
    categoria: 'Salario',
    fecha_emision: iso,
    fecha_pago: iso,
    fecha_limite: iso,
    label: 'Salario',
    nota: params.nota,
    es_recurrente: true,
    frecuencia_recurrencia: 'mensual',
    activo: true,
    _salarySource: true,
    _fortnight: params.fortnight,
  }
}

function buildAguinaldoEntry(year, amount) {
  const iso = `${year}-12-31T00:00:00`
  return {
    cuenta: 'Cash Colones',
    tipo_moneda: 'CRC',
    monto: amount,
    categoria: 'Aguinaldo',
    fecha_emision: iso,
    fecha_pago: iso,
    fecha_limite: iso,
    label: 'Aguinaldo',
    nota: `${AGUINALDO_DOCS.law} · MTSS`,
    es_recurrente: true,
    frecuencia_recurrencia: 'anual',
    activo: true,
    _salarySource: true,
    _aguinaldo: true,
  }
}

/**
 * Years whose Dec 31 may fall in the current filter window.
 */
function yearsForAguinaldo(filter) {
  const years = new Set()
  for (const { year, month } of getMonthsMatchingFilter(filter)) {
    if (month === 12) years.add(year)
  }
  return [...years]
}

export function buildSalaryIncomeForFilter(filter, inputs, result) {
  const entries = []
  const firstDay = inputs.firstFortnightPayDay ?? DEFAULT_SALARY_INPUTS.firstFortnightPayDay
  const secondDay = inputs.secondFortnightPayDay ?? DEFAULT_SALARY_INPUTS.secondFortnightPayDay

  for (const { year, month } of getMonthsMatchingFilter(filter)) {
    const monthEntries = [
      buildSalaryEntry({
        year,
        month,
        payDay: firstDay,
        monto: result.firstFortnight,
        nota: '1ra quincena',
        fortnight: 1,
      }),
      buildSalaryEntry({
        year,
        month,
        payDay: secondDay,
        monto: result.secondFortnight,
        nota: '2da quincena',
        fortnight: 2,
      }),
    ]

    for (const entry of monthEntries) {
      if (matchesPeriod(getItemDate(entry), filter)) entries.push(entry)
    }
  }

  const aguinaldoAmount = result.aguinaldo ?? result.aguinaldoDetail?.amount
  if (aguinaldoAmount != null && Number(aguinaldoAmount) > 0) {
    for (const year of yearsForAguinaldo(filter)) {
      const entry = buildAguinaldoEntry(year, aguinaldoAmount)
      if (matchesPeriod(getItemDate(entry), filter)) entries.push(entry)
    }
  }

  return entries
}
