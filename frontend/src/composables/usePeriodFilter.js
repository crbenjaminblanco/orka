import { reactive, ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  getDefaultFilter,
  getAnchorDate,
  toFilterFromDate,
  shiftDay,
  shiftMonth,
  shiftWeek,
  shiftQuarter,
  getISOWeekRange,
  formatPeriodLabel,
} from '@/utils/dateFilter'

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

export function usePeriodFilter() {
  function setGranularity(granularity) {
    if (granularity === periodFilter.granularity) return
    const anchor = getAnchorDate(periodFilter)
    Object.assign(periodFilter, toFilterFromDate(anchor, granularity))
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

  return {
    filter: periodFilter,
    setGranularity,
    goPrev,
    goNext,
    resetToNow,
  }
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
