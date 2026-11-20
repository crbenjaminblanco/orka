import { ref, watch, computed } from 'vue'
import { fetchFinanceData, fetchFinancePeriod } from '@/services/financeApi'
import { periodFilter } from '@/composables/usePeriodFilter'
import { setFxRate } from '@/composables/useFxRate'

const expenses = ref([])
const income = ref([])
const loans = ref([])
const accounts = ref([])
const filteredExpenses = ref([])
const filteredIncome = ref([])
const filteredLoans = ref([])
const propiedades = ref([])
const balanceByCurrency = ref({})
const balanceCombinedCrc = ref(null)
const totalExpenses = ref(0)
const totalIncome = ref(0)
const totalLoans = ref(0)

const loaded = ref(false)
const loading = ref(false)
const periodLoading = ref(false)
const errorKey = ref(null)

let periodRequestId = 0

async function loadPeriod() {
  if (!loaded.value) return

  const requestId = ++periodRequestId
  periodLoading.value = true

  try {
    const data = await fetchFinancePeriod(periodFilter)
    if (requestId !== periodRequestId) return

    filteredExpenses.value = data.expenses
    filteredIncome.value = data.income
    filteredLoans.value = data.loans
    if (Array.isArray(data.propiedades)) {
      propiedades.value = data.propiedades
    }
    balanceByCurrency.value = data.balanceByCurrency
    balanceCombinedCrc.value = data.balanceCombinedCrc || null
    setFxRate(data.fx)
    totalExpenses.value = data.counts.expenses
    totalIncome.value = data.counts.income
    totalLoans.value = data.counts.loans
  } catch (e) {
    if (requestId !== periodRequestId) return
    console.error('Period load failed:', e)
  } finally {
    if (requestId === periodRequestId) periodLoading.value = false
  }
}

watch(
  periodFilter,
  () => {
    if (loaded.value) loadPeriod()
  },
  { deep: true },
)

async function loadData({ force = false, silent = false } = {}) {
  if ((loaded.value || loading.value) && !force) return

  loading.value = true
  if (!silent) errorKey.value = null

  try {
    const data = await fetchFinanceData()
    expenses.value = data.expenses
    income.value = data.income
    loans.value = data.loans
    accounts.value = data.accounts
    propiedades.value = Array.isArray(data.propiedades) ? data.propiedades : []
    loaded.value = true
    await loadPeriod()
  } catch (e) {
    console.error('Finance load failed:', e)
    if (!silent || !loaded.value) errorKey.value = 'common.loadError'
  } finally {
    loading.value = false
  }
}

async function reloadData() {
  await loadData({ force: true, silent: loaded.value })
}

export { reloadData, loadPeriod, loaded }

export function useFinances() {
  return {
    expenses,
    income,
    incomeWithSalary: filteredIncome,
    filteredExpenses,
    filteredIncome,
    filteredLoans,
    propiedades,
    balanceByCurrency,
    balanceCombinedCrc,
    loans,
    accounts,
    periodFilter,
    loaded,
    loading,
    periodLoading,
    errorKey,
    totalExpenses,
    totalIncome,
    totalLoans,
    totalAccounts: computed(() => accounts.value.length),
    loadData,
    reloadData,
    refreshPeriod: loadPeriod,
  }
}

export function getItemByTypeAndIndex(type, index) {
  const idx = Number(index)
  const filteredMap = {
    expenses: filteredExpenses.value,
    income: filteredIncome.value,
    loans: filteredLoans.value,
  }
  // Prefer the period instance (has cuota_numero / saldo for the viewed month)
  const fromPeriod = filteredMap[type]?.find((item) => item._originalIndex === idx)
  if (fromPeriod) return fromPeriod

  const map = {
    expenses: expenses.value,
    income: income.value,
    loans: loans.value,
  }
  return map[type]?.[idx] ?? null
}
