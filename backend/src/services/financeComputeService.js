import { getFinanceBundle, getSalaryProfile } from './financeService.js'
import { parsePeriodFilterQuery } from '../lib/parseFilterQuery.js'
import { expandRecurringForPeriod, buildBalanceByCurrency } from '../lib/recurring.js'
import { calculateSalary, buildSalaryIncomeForFilter } from '../lib/salary.js'
import { enrichLoan } from '../lib/loanCompute.js'
import { getAnchorDate, getItemDate, parseLocalDate } from '../lib/dateFilter.js'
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

export async function getFinancePeriod(query, userId) {
  const { filter, includeSalary } = parsePeriodFilterQuery(query)
  const bundle = await getFinanceBundle(userId)
  const fx = await resolveFx()

  const expenses = enrichItemsWithCrc(
    expandRecurringForPeriod(bundle.expenses, filter, { accounts: bundle.accounts }),
    fx,
  )
  const rawLoans = expandRecurringForPeriod(bundle.loans, filter, {
    accounts: bundle.accounts,
  })
  let income = enrichItemsWithCrc(
    expandRecurringForPeriod(bundle.income, filter, { accounts: bundle.accounts }),
    fx,
  )

  if (includeSalary) {
    const profile = await getSalaryProfile(userId)
    const salaryResult = calculateSalary(profile)
    const salaryIncome = buildSalaryIncomeForFilter(filter, profile, salaryResult)
    income = [...income, ...enrichItemsWithCrc(salaryIncome, fx)]
  }

  // Manual loans: cuota/saldo as of the occurrence. auto_pago uses today.
  const periodAnchor = getAnchorDate(filter)
  const loans = enrichItemsWithCrc(
    rawLoans.map((loan) => {
      const occDate = parseLocalDate(getItemDate(loan)) || periodAnchor
      return enrichLoan(loan, occDate)
    }),
    fx,
  )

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
    propiedades: bundle.propiedades,
    // Plantillas que se repiten, no solo las de este mes. Así un cobro anual entra en el total al año.
    recurringExpenses: enrichItemsWithCrc(
      bundle.expenses
        .map((item, index) => ({ ...item, _originalIndex: index }))
        .filter((item) => item.activo !== false && item.es_recurrente),
      fx,
    ),
  }
}
