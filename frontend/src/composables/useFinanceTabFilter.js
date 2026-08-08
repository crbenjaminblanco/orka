import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { resetPeriodFilter } from '@/composables/usePeriodFilter'

const FINANCE_TABS = new Set(['home', 'expenses', 'income', 'loans'])

export function isFinanceTabPath(path) {
  const segment = path.replace(/\/$/, '').split('/').pop() ?? ''
  return FINANCE_TABS.has(segment)
}

/** Whether the period filter should show (active route is a finance tab). */
export function useFinanceTabFilter() {
  const route = useRoute()
  const filterVisible = computed(() => isFinanceTabPath(route.path))
  return { filterVisible }
}

/** Call once from TabsLayout — resets period to today when entering a finance tab. */
export function useFinanceTabFilterLifecycle() {
  const route = useRoute()

  watch(
    () => route.path,
    (path) => {
      if (isFinanceTabPath(path)) resetPeriodFilter()
    },
    { immediate: true },
  )
}
