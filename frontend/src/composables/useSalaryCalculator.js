import { reactive, ref, watch } from 'vue'
import { DEFAULT_INPUTS } from '@/constants/salaryDefaults'
import { extractPayDay, sanitizeSalaryInput } from '@/utils/salaryInputs'
import {
  fetchSalaryProfile,
  isApiEnabled,
  saveSalaryProfile,
  calculateSalaryViaApi,
} from '@/services/financeApi'
import { loadPeriod } from '@/composables/useFinances'

const STORAGE_KEY = 'salary-calculator-inputs'
let apiHydrated = false

const EMPTY_RESULT = {
  monthlyBase: 0,
  grossTotal: 0,
  caja: 0,
  rent1: 0,
  rent2: 0,
  rent3: 0,
  rent4: 0,
  totalDeductions: 0,
  taxCredit: 0,
  netMonthly: 0,
  firstFortnight: 0,
  secondFortnight: 0,
  aguinaldo: 0,
  aguinaldoDetail: null,
}

function normalizeInputs(saved) {
  const merged = { ...DEFAULT_INPUTS, ...saved }

  if (merged.extraAmount == null) {
    if (saved.extras != null) {
      merged.extraAmount = saved.extras
    } else if (saved.celular != null || saved.luz != null) {
      merged.extraAmount = (saved.celular ?? 0) + (saved.luz ?? 0)
    }
  }

  const firstDay = merged.firstFortnightPayDay ?? merged.firstFortnightPayDate
  const secondDay = merged.secondFortnightPayDay ?? merged.secondFortnightPayDate

  const normalized = {
    annualBaseSalary: merged.annualBaseSalary,
    extraAmount: merged.extraAmount,
    overtime: merged.overtime ?? 0,
    bonus: merged.bonus ?? 0,
    aguinaldoMonthsWorked: merged.aguinaldoMonthsWorked ?? 12,
    cajaRate: merged.cajaRate,
    firstFortnightRate: merged.firstFortnightRate,
    taxCredit: merged.taxCredit,
    firstFortnightPayDay: extractPayDay(firstDay, DEFAULT_INPUTS.firstFortnightPayDay),
    secondFortnightPayDay: extractPayDay(secondDay, DEFAULT_INPUTS.secondFortnightPayDay),
  }

  for (const key of Object.keys(normalized)) {
    normalized[key] = sanitizeSalaryInput(key, normalized[key], DEFAULT_INPUTS[key])
  }

  return normalized
}

function loadInputs() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return { ...DEFAULT_INPUTS }
    return normalizeInputs(JSON.parse(saved))
  } catch {
    return { ...DEFAULT_INPUTS }
  }
}

const inputs = reactive(loadInputs())
const result = ref({ ...EMPTY_RESULT })
const saving = ref(false)
const saveErrorKey = ref(null)
const saveSuccess = ref(false)
const calculating = ref(false)

let calculateTimer = null
let calculateRequestId = 0

async function fetchResultFromApi() {
  const requestId = ++calculateRequestId
  calculating.value = true

  try {
    const payload = { ...inputs }
    const next = await calculateSalaryViaApi(payload)
    if (requestId === calculateRequestId) {
      result.value = next
    }
  } catch (error) {
    console.warn('Salary calculate API unavailable.', error)
  } finally {
    if (requestId === calculateRequestId) calculating.value = false
  }
}

function scheduleCalculate() {
  clearTimeout(calculateTimer)
  calculateTimer = setTimeout(fetchResultFromApi, 250)
}

async function hydrateFromApi(force = false) {
  if (!isApiEnabled()) return
  if (apiHydrated && !force) return

  try {
    const profile = await fetchSalaryProfile()
    if (profile) {
      Object.assign(inputs, normalizeInputs(profile))
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...inputs }))
    }
  } catch (error) {
    console.warn('Salary profile API unavailable, using local storage.', error)
  } finally {
    apiHydrated = true
    scheduleCalculate()
  }
}

void hydrateFromApi()

export async function reloadSalaryFromApi() {
  await hydrateFromApi(true)
}

watch(
  inputs,
  (value) => {
    for (const key of Object.keys(value)) {
      const sanitized = sanitizeSalaryInput(key, value[key], DEFAULT_INPUTS[key])
      if (sanitized !== value[key]) {
        value[key] = sanitized
      }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    saveSuccess.value = false
    scheduleCalculate()
  },
  { deep: true },
)

export function useSalaryCalculator() {
  function setInput(key, value) {
    inputs[key] = sanitizeSalaryInput(key, value, DEFAULT_INPUTS[key])
  }

  function resetInputs() {
    Object.assign(inputs, DEFAULT_INPUTS)
    saveSuccess.value = false
    saveErrorKey.value = null
    scheduleCalculate()
  }

  async function updateSalary() {
    saving.value = true
    saveErrorKey.value = null
    saveSuccess.value = false

    const payload = { ...inputs }

    try {
      if (isApiEnabled()) {
        await saveSalaryProfile(payload)
        result.value = await calculateSalaryViaApi(payload)
        await loadPeriod()
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      saveSuccess.value = true
    } catch (error) {
      console.warn('Failed to persist salary profile.', error)
      saveErrorKey.value = 'salary.updateError'
    } finally {
      saving.value = false
    }
  }

  return {
    inputs,
    result,
    setInput,
    resetInputs,
    updateSalary,
    saving,
    calculating,
    saveErrorKey,
    saveSuccess,
  }
}
