import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { resetPeriodFilter } from '@/composables/usePeriodFilter'

const FINANCE_TABS = new Set(['home', 'analytics', 'expenses', 'income', 'loans'])

export function isFinanceTabPath(path = '') {
  const segment = String(path).replace(/\/$/, '').split('/').pop() ?? ''
  return FINANCE_TABS.has(segment)
}

/** Whether the currency / period chrome applies to the active route. */
export function useFinanceTabFilter() {
  const route = useRoute()
  const filterVisible = computed(() => isFinanceTabPath(route.path))
  return { filterVisible, isFinanceTab: filterVisible }
}

/**
 * Call once from TabsLayout.
 * Resets period to the current month when entering a finance tab.
 * Currency filter is provided separately and persists across tabs.
 */
export function useFinanceTabFilterLifecycle() {
  const route = useRoute()

  watch(
    () => route.path,
    (path, previousPath) => {
      if (!isFinanceTabPath(path)) return
      // Skip duplicate fires for the same tab; reset when switching tabs or first enter.
      const nextTab = path.replace(/\/$/, '').split('/').pop()
      const prevTab = previousPath
        ? previousPath.replace(/\/$/, '').split('/').pop()
        : null
      if (previousPath != null && nextTab === prevTab) return
      resetPeriodFilter()
    },
    { immediate: true },
  )
}
