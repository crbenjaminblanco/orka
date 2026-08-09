import { resolveAccountTipo } from '@/utils/accounts'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import {
  amountInCrc,
  buildExpenseCategorySegments,
  buildLoanBalanceSegments,
  buildTabChartSegments,
} from '@/utils/tabCharts'
import { resolveTransactionTitle } from '@/utils/transactionTitle'

export const HOME_ACCOUNT_GROUPS = ['all', 'efectivo', 'debito', 'credito']

/** Known group labels used in JSON `label` / notes (Avalon, Fuerteventura, Zarcero, Ella). */
export const HOME_PLACE_KEYS = ['ella', 'avalon', 'fuerteventura', 'zarcero']

const PLACE_ALIASES = {
  avalon: ['avalon'],
  fuerteventura: [
    'fuerteventura',
    'municipalidad',
    'áreas verdes',
    'areas verdes',
  ],
  zarcero: ['zarcero'],
  ella: ['ella'],
}

/** Map cuenta name → account tipo. */
export function buildAccountTipoMap(accounts) {
  const map = new Map()
  for (const account of accounts || []) {
    if (account?.nombre) map.set(account.nombre, resolveAccountTipo(account))
  }
  return map
}

export function filterItemsByAccountGroup(items, group, tipoMap) {
  if (!group || group === 'all') return items || []
  return (items || []).filter((item) => {
    const tipo = tipoMap.get(item.cuenta) || 'debito'
    return tipo === group
  })
}

function itemSearchBlob(item) {
  return [item?.label, item?.nota, item?.origen, item?.categoria]
    .map((s) => String(s || '').toLowerCase())
    .join(' · ')
}

function placeAliasMatch(text, alias) {
  const value = String(text || '').toLowerCase().trim()
  if (!alias) return false
  if (value === alias) return true
  // Whole-token match so short keys like "ella" do not hit unrelated words.
  return new RegExp(`(?:^|[^a-záéíóúñ])${alias}(?:[^a-záéíóúñ]|$)`, 'i').test(value)
}

/** Match group via label first, then nota / origen. */
export function itemMatchesPlace(item, placeKey) {
  if (!placeKey || placeKey === 'all') return true
  const aliases = PLACE_ALIASES[placeKey] || [placeKey]
  const label = String(item?.label || '').toLowerCase().trim()
  if (aliases.some((alias) => label === alias)) return true
  const blob = itemSearchBlob(item)
  return aliases.some((alias) => placeAliasMatch(blob, alias))
}

export function filterItemsByPlace(items, placeKey) {
  if (!placeKey || placeKey === 'all') return items || []
  return (items || []).filter((item) => itemMatchesPlace(item, placeKey))
}

/** Places that actually appear in the period data (keep stable order). */
export function discoverPlacesInItems(expenses, income, loans) {
  const lists = [expenses, income, loans]
  return HOME_PLACE_KEYS.filter((place) =>
    lists.some((list) => (list || []).some((item) => itemMatchesPlace(item, place))),
  )
}

export function applyHomeFilters(items, { place = 'all' } = {}) {
  return filterItemsByPlace(items, place)
}

/** Keep native-currency rows only (Total keeps all). */
export function filterItemsByCurrencyTab(items, currencyTab = CURRENCY_FILTER_TOTAL) {
  if (!currencyTab || currencyTab === CURRENCY_FILTER_TOTAL) return items || []
  return (items || []).filter((item) => item?.tipo_moneda === currencyTab)
}

/**
 * Period lists → place → currency (home view model).
 */
export function scopeHomeItems(expenses, income, loans, { place = 'all', currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const byPlace = {
    expenses: applyHomeFilters(expenses, { place }),
    income: applyHomeFilters(income, { place }),
    loans: applyHomeFilters(loans, { place }),
  }
  return {
    expenses: filterItemsByCurrencyTab(byPlace.expenses, currencyTab),
    income: filterItemsByCurrencyTab(byPlace.income, currencyTab),
    loans: filterItemsByCurrencyTab(byPlace.loans, currencyTab),
    placeExpenses: byPlace.expenses,
    placeIncome: byPlace.income,
    placeLoans: byPlace.loans,
  }
}

function sumCrc(items) {
  return Math.round(
    (items || []).reduce((sum, item) => sum + amountInCrc(item), 0) * 100,
  ) / 100
}

/** Native currencies present in the filtered item sets. */
export function currenciesFromItems(expenses, income, loans) {
  const set = new Set()
  for (const list of [expenses, income, loans]) {
    for (const item of list || []) {
      if (item?.tipo_moneda) set.add(item.tipo_moneda)
    }
  }
  return [...set].sort((a, b) => {
    if (a === 'CRC') return -1
    if (b === 'CRC') return 1
    return a.localeCompare(b)
  })
}

function sumCurrency(items, code) {
  return Math.round(
    (items || [])
      .filter((item) => item.tipo_moneda === code)
      .reduce((sum, item) => sum + (Number(item.monto) || 0), 0) * 100,
  ) / 100
}

/**
 * Build period flow totals for chart / highlights.
 * Debts (loan installments) count as expenses in the outflow total.
 * @param {string} currencyTab
 */
export function buildHomeFlow({
  expenses,
  income,
  loans,
  currencyTab = CURRENCY_FILTER_TOTAL,
}) {
  if (currencyTab === CURRENCY_FILTER_TOTAL) {
    const inc = sumCrc(income)
    const expCore = sumCrc(expenses)
    const loan = sumCrc(loans)
    const expense = Math.round((expCore + loan) * 100) / 100
    return {
      income: inc,
      expense,
      expenseCore: expCore,
      loan,
      net: Math.round((inc - expense) * 100) / 100,
      displayCurrency: 'CRC',
      combined: true,
    }
  }

  const inc = sumCurrency(income, currencyTab)
  const expCore = sumCurrency(expenses, currencyTab)
  const loan = sumCurrency(loans, currencyTab)
  const expense = Math.round((expCore + loan) * 100) / 100
  return {
    income: inc,
    expense,
    expenseCore: expCore,
    loan,
    net: Math.round((inc - expense) * 100) / 100,
    displayCurrency: currencyTab,
    combined: false,
  }
}

/**
 * Line-item breakdown for the period flow detail sheet.
 * Amounts follow the same currency tab rules as `buildHomeFlow`.
 * Loan installments are listed under expenses (still link to debt detail).
 */
export function buildFlowDetailSections({
  expenses,
  income,
  loans,
  currencyTab = CURRENCY_FILTER_TOTAL,
}) {
  const combined = currencyTab === CURRENCY_FILTER_TOTAL
  const displayCurrency = combined ? 'CRC' : currencyTab

  function rowsFor(items, routeType, titleType) {
    let list = items || []
    if (!combined) {
      list = list.filter((item) => item?.tipo_moneda === currencyTab)
    }

    return list
      .map((item) => {
        const amount = combined ? amountInCrc(item) : Number(item.monto) || 0
        return {
          key: `${routeType}-${item._originalIndex ?? item.id ?? item.fecha}-${item.cuenta}-${amount}`,
          item,
          routeType,
          titleType,
          title: resolveTransactionTitle(item, titleType),
          amount: Math.round(amount * 100) / 100,
          currency: displayCurrency,
          nativeCurrency: item.tipo_moneda,
          nativeAmount: Number(item.monto) || 0,
          account: item.cuenta || '',
          crcAmount: item.monto_crc != null ? Number(item.monto_crc) : null,
        }
      })
      .filter((row) => row.amount > 0)
      .sort((a, b) => b.amount - a.amount)
  }

  const incomeRows = rowsFor(income, 'income', 'income')
  const expenseRows = [
    ...rowsFor(expenses, 'expenses', 'expense'),
    ...rowsFor(loans, 'loans', 'loan'),
  ].sort((a, b) => b.amount - a.amount)

  const sum = (rows) =>
    Math.round(rows.reduce((acc, row) => acc + row.amount, 0) * 100) / 100

  const incomeTotal = sum(incomeRows)
  const expenseTotal = sum(expenseRows)
  const loanTotal = sum(expenseRows.filter((row) => row.routeType === 'loans'))

  return {
    displayCurrency,
    combined,
    income: incomeTotal,
    expense: expenseTotal,
    loan: loanTotal,
    net: Math.round((incomeTotal - expenseTotal) * 100) / 100,
    sections: [
      { key: 'income', routeType: 'income', rows: incomeRows, total: incomeTotal },
      { key: 'expense', routeType: 'expenses', rows: expenseRows, total: expenseTotal },
    ].filter((section) => section.rows.length > 0),
  }
}

/** Extra home insight charts from period lists. */
export function buildHomeInsightCharts(expenses, income, loans, { t, te, currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const opts = { t, te, currencyTab }
  const priority = buildTabChartSegments(expenses, 'expense', opts)
  const categories = buildExpenseCategorySegments(expenses, opts)
  const incomeSources = buildTabChartSegments(income, 'income', opts)
  const loanInstallments = buildTabChartSegments(loans, 'loan', opts)
  const loanBalances = buildLoanBalanceSegments(loans, { t, currencyTab })

  return {
    priority,
    categories,
    incomeSources,
    loanInstallments,
    loanBalances,
  }
}
