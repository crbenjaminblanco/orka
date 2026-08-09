import { computed, inject, provide, readonly, ref, toValue } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  CURRENCY_FILTER_OPTIONS,
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  displayCurrencyForFilter,
  isCombinedCurrencyTab,
} from '@/constants/currencyFilter'
import { filterItemsByCurrencyTab } from '@/utils/homeCharts'
import { usePeriodEmptyLabel } from '@/composables/usePeriodFilter'

export {
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  CURRENCY_FILTER_OPTIONS,
  isCombinedCurrencyTab,
}
export const currencyFilterKey = Symbol('orkaCurrencyFilter')

/**
 * App-level currency filter for finance tabs.
 * Create once via `provideCurrencyFilter()` in TabsLayout; consume with `useCurrencyFilter()`.
 */
export function createCurrencyFilter() {
  const currencyTab = ref(CURRENCY_FILTER_TOTAL)

  const isTotal = computed(() => isCombinedCurrencyTab(currencyTab.value))

  const displayCurrency = computed(() =>
    displayCurrencyForFilter(currencyTab.value),
  )

  function setCurrencyTab(id) {
    if (!CURRENCY_FILTER_OPTIONS.includes(id)) return
    currencyTab.value = id
  }

  return {
    currencyTab: readonly(currencyTab),
    isTotal,
    displayCurrency,
    setCurrencyTab,
    CURRENCY_FILTER_TOTAL,
    CURRENCY_FILTER_USD_ALL,
  }
}

export function provideCurrencyFilter() {
  const api = createCurrencyFilter()
  provide(currencyFilterKey, api)
  return api
}

export function useCurrencyFilter() {
  const api = inject(currencyFilterKey, null)
  if (!api) {
    throw new Error(
      '[Orka] useCurrencyFilter() requires provideCurrencyFilter() in TabsLayout.',
    )
  }
  return api
}

/**
 * Period list → currency-scoped list + empty copy for finance tabs.
 * @param {import('vue').MaybeRefOrGetter<unknown[]>} sourceItems
 */
export function useCurrencyScopedItems(sourceItems) {
  const { t } = useI18n()
  const { currencyTab, isTotal } = useCurrencyFilter()
  const periodEmptyLabel = usePeriodEmptyLabel()

  const viewItems = computed(() =>
    filterItemsByCurrencyTab(toValue(sourceItems) || [], currencyTab.value),
  )

  const viewEmptyLabel = computed(() => {
    const source = toValue(sourceItems) || []
    if (!source.length) return periodEmptyLabel.value
    if (!isTotal.value && !viewItems.value.length) {
      return t('home.currencyEmpty', { currency: currencyTab.value })
    }
    return periodEmptyLabel.value
  })

  return {
    currencyTab,
    isTotal,
    viewItems,
    viewEmptyLabel,
  }
}
