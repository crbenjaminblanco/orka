import { getFinanceBundle, getSalaryProfile } from './financeService.js'
import { parsePeriodFilterQuery } from '../lib/parseFilterQuery.js'
import { expandRecurringForPeriod, buildBalanceByCurrency } from '../lib/recurring.js'
import { calculateSalary, buildSalaryIncomeForFilter } from '../lib/salary.js'

export function getFinancePeriod(query) {
  const { filter, includeSalary } = parsePeriodFilterQuery(query)
  const bundle = getFinanceBundle()

  const expenses = expandRecurringForPeriod(bundle.expenses, filter)
  const loans = expandRecurringForPeriod(bundle.loans, filter)
  let income = expandRecurringForPeriod(bundle.income, filter)

  if (includeSalary) {
    const profile = getSalaryProfile()
    const salaryResult = calculateSalary(profile)
    const salaryIncome = buildSalaryIncomeForFilter(filter, profile, salaryResult)
    income = [...income, ...salaryIncome]
  }

  return {
    filter,
    counts: {
      expenses: expenses.length,
      income: income.length,
      loans: loans.length,
    },
    balanceByCurrency: buildBalanceByCurrency(expenses, income, loans),
    expenses,
    income,
    loans,
  }
}
