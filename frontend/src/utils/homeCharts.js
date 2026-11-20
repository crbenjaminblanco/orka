import { resolveAccountTipo } from '@/utils/accounts'
import {
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  displayCurrencyForFilter,
  isCombinedCurrencyTab,
} from '@/constants/currencyFilter'
import {
  amountForCurrencyTab,
  amountInCrc,
  amountInUsd,
  buildExpenseCategorySegments,
  buildLoanBalanceSegments,
  buildTabChartSegments,
} from '@/utils/tabCharts'
import { isExpensePriority, resolveTransactionTitle } from '@/utils/transactionTitle'
import {
  buildPropiedadMap,
  partitionByInvestment,
} from '@/utils/properties'

export const HOME_ACCOUNT_GROUPS = ['all', 'efectivo', 'debito', 'credito']

/** Known group labels used in JSON `label` / notes (Ella, Fuerteventura, Zarcero). */
export const HOME_PLACE_KEYS = ['ella', 'fuerteventura', 'zarcero']

/** Daughter / family support — first-class budget group, same idea as rental investment. */
export const FAMILY_PLACE_KEY = 'ella'

const PLACE_ALIASES = {
  fuerteventura: [
    'fuerteventura',
    'municipalidad',
    'impuestos de vivienda',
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

export function rejectItemsByPlace(items, placeKey) {
  if (!placeKey || placeKey === 'all') return items || []
  return (items || []).filter((item) => !itemMatchesPlace(item, placeKey))
}

/**
 * Split lists into a named place vs the rest (Ella, a property label, …).
 * @returns {{ inside: { expenses, income, loans }, outside: { expenses, income, loans } }}
 */
export function partitionByPlace(expenses, income, loans, placeKey) {
  const inside = { expenses: [], income: [], loans: [] }
  const outside = { expenses: [], income: [], loans: [] }
  const split = (list, key) => {
    for (const item of list || []) {
      ;(itemMatchesPlace(item, placeKey) ? inside : outside)[key].push(item)
    }
  }
  split(expenses, 'expenses')
  split(income, 'income')
  split(loans, 'loans')
  return { inside, outside }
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

/** Keep native-currency rows only (combined modes keep all). */
export function filterItemsByCurrencyTab(items, currencyTab = CURRENCY_FILTER_TOTAL) {
  if (isCombinedCurrencyTab(currencyTab)) return items || []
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

function sumUsd(items) {
  return Math.round(
    (items || []).reduce((sum, item) => sum + amountInUsd(item), 0) * 100,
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

  if (currencyTab === CURRENCY_FILTER_USD_ALL) {
    const inc = sumUsd(income)
    const expCore = sumUsd(expenses)
    const loan = sumUsd(loans)
    const expense = Math.round((expCore + loan) * 100) / 100
    return {
      income: inc,
      expense,
      expenseCore: expCore,
      loan,
      net: Math.round((inc - expense) * 100) / 100,
      displayCurrency: 'USD',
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
 * What personal-finance experts pull from a budget at a glance:
 * net cash flow, savings rate, and must/need/want (+ debt) mix.
 * Rental investment and family support (Ella) are netted as their own groups
 * so lifestyle must/need/want % stay accurate. Cash impact still counts.
 * Target savings rate mirrors the classic 20% (50/30/20).
 */
export function buildBudgetInsight({
  expenses,
  income,
  loans,
  propiedades = [],
  currencyTab = CURRENCY_FILTER_TOTAL,
  targetSavingsRate = 20,
} = {}) {
  const propiedadMap = buildPropiedadMap(propiedades)
  const { personal, investment } = partitionByInvestment(
    expenses,
    income,
    loans,
    propiedadMap,
  )
  const { inside: family, outside: lifestyle } = partitionByPlace(
    personal.expenses,
    personal.income,
    personal.loans,
    FAMILY_PLACE_KEY,
  )

  const amountOf = (item) => amountForCurrencyTab(item, currencyTab)
  const sumList = (list) =>
    Math.round(
      (list || []).reduce((acc, item) => {
        const value = amountOf(item)
        return value > 0 ? acc + value : acc
      }, 0) * 100,
    ) / 100

  const invIncome = sumList(investment.income)
  const invExpense = sumList(investment.expenses)
  const invLoan = sumList(investment.loans)
  const propertyNet = Math.round((invIncome - invExpense - invLoan) * 100) / 100
  const propertyDeficit = propertyNet < 0 ? Math.abs(propertyNet) : 0

  const lifestyleFlow = buildHomeFlow({
    expenses: lifestyle.expenses,
    income: lifestyle.income,
    loans: lifestyle.loans,
    currencyTab,
  })
  const familyFlow = buildHomeFlow({
    expenses: family.expenses,
    income: family.income,
    loans: family.loans,
    currencyTab,
  })
  const familyOutflow = familyFlow.expense

  const buckets = { must: 0, need: 0, want: 0, debt: 0, ella: 0, property: 0, other: 0 }
  for (const item of lifestyle.expenses || []) {
    const value = amountOf(item)
    if (value <= 0) continue
    if (isExpensePriority(item?.prioridad)) buckets[item.prioridad] += value
    else buckets.other += value
  }
  for (const item of lifestyle.loans || []) {
    const value = amountOf(item)
    if (value > 0) buckets.debt += value
  }
  if (familyOutflow > 0) buckets.ella = familyOutflow
  if (propertyDeficit > 0) buckets.property = propertyDeficit

  for (const key of Object.keys(buckets)) {
    buckets[key] = Math.round(buckets[key] * 100) / 100
  }

  const expense =
    Math.round((lifestyleFlow.expense + familyOutflow + propertyDeficit) * 100) / 100
  const incomeTotal = lifestyleFlow.income
  const net = Math.round((incomeTotal - expense) * 100) / 100
  const outflow = expense

  const allocationOrder = ['must', 'need', 'want', 'debt', 'ella', 'property', 'other']
  const allocation = allocationOrder
    .map((key) => {
      const value = buckets[key]
      const pct = outflow > 0 ? Math.round((value / outflow) * 1000) / 10 : 0
      return { key, value, pct }
    })
    .filter((row) => row.value > 0)

  const savingsRate =
    incomeTotal > 0 && net > 0
      ? Math.round((net / incomeTotal) * 1000) / 10
      : 0
  const spendRate =
    incomeTotal > 0
      ? Math.round((Math.min(expense, incomeTotal) / incomeTotal) * 1000) / 10
      : expense > 0
        ? 100
        : 0

  let status = 'empty'
  if (incomeTotal > 0 || expense > 0) {
    if (net < 0) status = 'deficit'
    else if (savingsRate >= targetSavingsRate) status = 'healthy'
    else if (net > 0) status = 'thin'
    else status = 'flat'
  }

  return {
    income: incomeTotal,
    expense,
    loan: lifestyleFlow.loan,
    net,
    savingsRate,
    spendRate,
    targetSavingsRate,
    allocation,
    buckets,
    status,
    propertyNet,
    propertyDeficit,
    familyOutflow,
    familyNet: familyFlow.net,
  }
}

/**
 * Line-item breakdown for the period flow detail sheet.
 * Amounts follow the same currency tab rules as `buildHomeFlow`.
 * Loan installments are listed under expenses (still link to debt detail).
 * Optional synthetic rows (`propertyDeficit`, `familyOutflow`) keep lifestyle
 * totals aligned with BudgetPulse after those groups are pulled out of the lists.
 */
export function buildFlowDetailSections({
  expenses,
  income,
  loans,
  currencyTab = CURRENCY_FILTER_TOTAL,
  propertyDeficit = 0,
  propertyDeficitTitle = '',
  familyOutflow = 0,
  familyOutflowTitle = '',
} = {}) {
  const combined = isCombinedCurrencyTab(currencyTab)
  const displayCurrency =
    currencyTab === CURRENCY_FILTER_USD_ALL
      ? 'USD'
      : combined
        ? 'CRC'
        : currencyTab

  function rowsFor(items, routeType, titleType) {
    let list = items || []
    if (!combined) {
      list = list.filter((item) => item?.tipo_moneda === currencyTab)
    }

    return list
      .map((item) => {
        const amount = amountForCurrencyTab(item, currencyTab)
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
  ]

  function pushSynthetic(key, amount, title, kind) {
    const value = Math.round(Number(amount) * 100) / 100
    if (value <= 0 || !title) return
    expenseRows.push({
      key,
      item: null,
      routeType: null,
      titleType: 'expense',
      title,
      amount: value,
      currency: displayCurrency,
      nativeCurrency: displayCurrency,
      nativeAmount: value,
      account: '',
      crcAmount: null,
      synthetic: true,
      syntheticKind: kind,
    })
  }

  pushSynthetic('property-top-up', propertyDeficit, propertyDeficitTitle, 'property')
  pushSynthetic('family-group', familyOutflow, familyOutflowTitle, 'family')

  expenseRows.sort((a, b) => b.amount - a.amount)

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

/** Portfolio loan list for a hub card sheet (remaining balance, not period cuota). */
export function buildLoanHubDetail({ loans, currencyTab = CURRENCY_FILTER_TOTAL } = {}) {
  const combined = isCombinedCurrencyTab(currencyTab)
  const displayCurrency = displayCurrencyForFilter(currencyTab)
  const list = filterItemsByCurrencyTab(loans, currencyTab)

  const rows = list
    .map((item) => {
      const amount = amountForCurrencyTab(item, currencyTab, {
        field: 'saldo_pendiente',
        crcField: 'saldo_pendiente_crc',
      })
      return {
        key: `loans-${item._originalIndex ?? item.id ?? item.origen}-${item.cuenta}-${amount}`,
        item,
        routeType: 'loans',
        titleType: 'loan',
        title: resolveTransactionTitle(item, 'loan'),
        amount: Math.round(amount * 100) / 100,
        currency: displayCurrency,
        nativeCurrency: item.tipo_moneda,
        nativeAmount: Number(item.saldo_pendiente ?? item.monto) || 0,
        account: item.cuenta || '',
        crcAmount: item.saldo_pendiente_crc != null ? Number(item.saldo_pendiente_crc) : null,
      }
    })
    .filter((row) => Number.isFinite(row.amount))
    .sort((a, b) => b.amount - a.amount)

  const remaining = Math.round(rows.reduce((acc, row) => acc + row.amount, 0) * 100) / 100

  return {
    displayCurrency,
    combined,
    income: 0,
    expense: remaining,
    loan: remaining,
    net: -remaining,
    remaining,
    count: rows.length,
    sections: rows.length
      ? [{ key: 'loan', routeType: 'loans', rows, total: remaining }]
      : [],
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
