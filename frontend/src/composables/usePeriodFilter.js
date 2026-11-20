import { computed, inject, provide, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  getDefaultFilter,
  toFilterFromDate,
  shiftDay,
  shiftMonth,
  shiftWeek,
  shiftQuarter,
  getISOWeekRange,
  formatPeriodLabel,
  dateForGranularitySwitch,
} from '@/utils/dateFilter'

export const periodFilterKey = Symbol('orkaPeriodFilter')

/** Shared period filter — reset on each finance tab enter (no persistence). */
export const periodFilter = reactive(getDefaultFilter())

/** Bumped on each tab reset so IonSegment remounts cleanly. */
export const periodFilterResetToken = ref(0)

/** Reset to today in month view. Called when a finance tab becomes active. */
export function resetPeriodFilter() {
  Object.assign(periodFilter, getDefaultFilter())
  periodFilterResetToken.value += 1
}

function syncFromDate(date) {
  Object.assign(periodFilter, toFilterFromDate(date, periodFilter.granularity))
}

function syncFromWeek(weekYear, week) {
  const { start } = getISOWeekRange(weekYear, week)
  Object.assign(periodFilter, toFilterFromDate(start, 'week'))
}

function createPeriodFilterApi() {
  function setGranularity(granularity) {
    if (granularity === periodFilter.granularity) return
    const date = dateForGranularitySwitch(periodFilter, granularity)
    Object.assign(periodFilter, toFilterFromDate(date, granularity))
  }

  function goPrev() {
    switch (periodFilter.granularity) {
      case 'day': {
        const next = shiftDay(periodFilter.year, periodFilter.month, periodFilter.day, -1)
        syncFromDate(new Date(next.year, next.month - 1, next.day))
        break
      }
      case 'week': {
        const next = shiftWeek(periodFilter.weekYear, periodFilter.week, -1)
        syncFromWeek(next.weekYear, next.week)
        break
      }
      case 'month': {
        const next = shiftMonth(periodFilter.year, periodFilter.month, -1)
        syncFromDate(new Date(next.year, next.month - 1, periodFilter.day))
        break
      }
      case 'quarter': {
        const next = shiftQuarter(periodFilter.year, periodFilter.quarter, -1)
        syncFromDate(new Date(next.year, (next.quarter - 1) * 3, 1))
        break
      }
      case 'year':
        syncFromDate(new Date(periodFilter.year - 1, periodFilter.month - 1, periodFilter.day))
        break
      default:
        break
    }
  }

  function goNext() {
    switch (periodFilter.granularity) {
      case 'day': {
        const next = shiftDay(periodFilter.year, periodFilter.month, periodFilter.day, 1)
        syncFromDate(new Date(next.year, next.month - 1, next.day))
        break
      }
      case 'week': {
        const next = shiftWeek(periodFilter.weekYear, periodFilter.week, 1)
        syncFromWeek(next.weekYear, next.week)
        break
      }
      case 'month': {
        const next = shiftMonth(periodFilter.year, periodFilter.month, 1)
        syncFromDate(new Date(next.year, next.month - 1, periodFilter.day))
        break
      }
      case 'quarter': {
        const next = shiftQuarter(periodFilter.year, periodFilter.quarter, 1)
        syncFromDate(new Date(next.year, (next.quarter - 1) * 3, 1))
        break
      }
      case 'year':
        syncFromDate(new Date(periodFilter.year + 1, periodFilter.month - 1, periodFilter.day))
        break
      default:
        break
    }
  }

  function resetToNow() {
    resetPeriodFilter()
  }

  /** Jump to a calendar date keeping the current granularity. */
  function setFromDate(date) {
    if (!date) return
    Object.assign(periodFilter, toFilterFromDate(date, periodFilter.granularity))
  }

  return {
    filter: periodFilter,
    resetToken: periodFilterResetToken,
    setGranularity,
    setFromDate,
    goPrev,
    goNext,
    resetToNow,
    resetPeriodFilter,
  }
}

const periodFilterApi = createPeriodFilterApi()

/** Provide the shared period API to finance tab descendants. */
export function providePeriodFilter() {
  provide(periodFilterKey, periodFilterApi)
  return periodFilterApi
}

export function usePeriodFilter() {
  return inject(periodFilterKey, periodFilterApi)
}

const PERIOD_FILTER_TABS_ID = 'period-filter-tabs'

/** Shared open state for the mobile filters sheet. */
export const periodFiltersOpen = ref(false)

/** Open filters (mobile sheet) and/or scroll to the period controls. */
export function focusPeriodFilterTabs() {
  periodFiltersOpen.value = true

  window.requestAnimationFrame(() => {
    const el = document.getElementById(PERIOD_FILTER_TABS_ID)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('period-filter--flash')
    el.focus?.({ preventScroll: true })
    window.setTimeout(() => {
      el.classList.remove('period-filter--flash')
    }, 1200)
  })
}

/** Label for empty lists: "Sin movimientos en {period}" */
export function usePeriodEmptyLabel() {
  const { t, locale } = useI18n()

  return computed(() =>
    t('filter.noDataForPeriod', {
      period: formatPeriodLabel(periodFilter, locale.value, t),
    }),
  )
}
