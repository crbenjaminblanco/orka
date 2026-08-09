import { getFinanceBundle, getSalaryProfile } from './financeService.js'
import { parsePeriodFilterQuery } from '../lib/parseFilterQuery.js'
import { expandRecurringForPeriod, buildBalanceByCurrency } from '../lib/recurring.js'
import { calculateSalary, buildSalaryIncomeForFilter } from '../lib/salary.js'
import { enrichLoans } from '../lib/loanCompute.js'
import { getAnchorDate } from '../lib/dateFilter.js'
import { getUsdCrcRate } from './fxService.js'
import {
  buildCombinedCrcBalance,
  enrichItemsWithCrc,
  toCrc,
} from '../lib/fxConvert.js'

async function resolveFx({ force = false } = {}) {
  try {
    return await getUsdCrcRate({ force })
  } catch (error) {
    console.warn('[fx] USD/CRC rate unavailable:', error.message)
    return null
  }
}

function attachCrcToBalances(balanceByCurrency, fx) {
  if (!fx?.venta) return balanceByCurrency
  const out = {}
  for (const [code, entry] of Object.entries(balanceByCurrency || {})) {
    const next = { ...entry, breakdown: { ...entry.breakdown } }
    if (code !== 'CRC') {
      const totalCrc = toCrc(entry.total, code, fx)
      if (totalCrc != null) next.total_crc = totalCrc
    }
    out[code] = next
  }
  return out
}

export async function getFinancePeriod(query) {
  const { filter, includeSalary } = parsePeriodFilterQuery(query)
  const bundle = getFinanceBundle()
  const fx = await resolveFx()

  const expenses = enrichItemsWithCrc(
    expandRecurringForPeriod(bundle.expenses, filter),
    fx,
  )
  const rawLoans = expandRecurringForPeriod(bundle.loans, filter)
  let income = enrichItemsWithCrc(
    expandRecurringForPeriod(bundle.income, filter),
    fx,
  )

  if (includeSalary) {
    const profile = getSalaryProfile()
    const salaryResult = calculateSalary(profile)
    const salaryIncome = buildSalaryIncomeForFilter(filter, profile, salaryResult)
    income = [...income, ...enrichItemsWithCrc(salaryIncome, fx)]
  }

  // Cuota/saldo as of the period being viewed (not always "today")
  const loans = enrichItemsWithCrc(enrichLoans(rawLoans, getAnchorDate(filter)), fx)

  const balanceByCurrency = attachCrcToBalances(
    buildBalanceByCurrency(expenses, income, loans),
    fx,
  )

  return {
    filter,
    fx,
    counts: {
      expenses: expenses.length,
      income: income.length,
      loans: loans.length,
    },
    balanceByCurrency,
    balanceCombinedCrc: buildCombinedCrcBalance(balanceByCurrency, fx),
    expenses,
    income,
    loans,
  }
}
