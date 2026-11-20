import { amountForCurrencyTab } from '@/utils/tabCharts'
import { CURRENCY_FILTER_TOTAL, displayCurrencyForFilter } from '@/constants/currencyFilter'
import { getPeriodAxisBuckets, itemPeriodAxisKey } from '@/utils/dateFilter'
import { roundMoney } from '@/utils/format'

function niceStep(span, count) {
  const raw = span / Math.max(1, count)
  if (!(raw > 0) || !Number.isFinite(raw)) return 1
  const mag = 10 ** Math.floor(Math.log10(raw))
  const residual = raw / mag
  if (residual >= 5) return 5 * mag
  if (residual >= 2) return 2 * mag
  return mag
}

/** Even Y ticks covering min..max (includes 0 when the series crosses it). */
export function niceAxisTicks(min, max, count = 4) {
  let lo = Number.isFinite(min) ? min : 0
  let hi = Number.isFinite(max) ? max : 0
  if (hi === lo) {
    if (hi === 0) hi = 1
    else lo = Math.min(0, lo)
    hi = Math.max(hi, lo + Math.abs(hi) * 0.25)
  }
  if (lo > 0) lo = 0
  if (hi < 0) hi = 0

  const step = niceStep(hi - lo, count)
  const niceMin = Math.floor(lo / step) * step
  const niceMax = Math.ceil(hi / step) * step
  const ticks = []
  const steps = Math.round((niceMax - niceMin) / step)
  for (let i = 0; i <= steps; i += 1) {
    ticks.push(roundMoney(niceMin + i * step))
  }
  return { min: niceMin, max: niceMax, ticks }
}

/**
 * Income / expense(+loans) / net series for a period cartesian chart.
 */
export function buildPeriodAxisSeries({
  expenses = [],
  income = [],
  loans = [],
  filter,
  currencyTab = CURRENCY_FILTER_TOTAL,
  locale = 'es-CR',
  byPayDate = false,
} = {}) {
  const granularity = filter?.granularity || 'month'
  const buckets = getPeriodAxisBuckets(filter, locale)
  const points = buckets.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    date: bucket.date,
    income: 0,
    expense: 0,
    net: 0,
  }))
  const index = new Map(points.map((point, i) => [point.key, i]))

  const add = (item, field) => {
    const key = itemPeriodAxisKey(item, granularity, { byPayDate })
    const i = index.get(key)
    if (i == null) return
    const value = amountForCurrencyTab(item, currencyTab)
    if (value > 0) points[i][field] = roundMoney(points[i][field] + value)
  }

  for (const item of income) add(item, 'income')
  for (const item of expenses) add(item, 'expense')
  for (const item of loans) add(item, 'expense')

  for (const point of points) {
    point.net = roundMoney(point.income - point.expense)
  }

  const incomeTotal = roundMoney(points.reduce((sum, point) => sum + point.income, 0))
  const expenseTotal = roundMoney(points.reduce((sum, point) => sum + point.expense, 0))
  const net = roundMoney(incomeTotal - expenseTotal)
  const yMin = Math.min(0, ...points.map((p) => p.net))
  const yMax = Math.max(0, ...points.map((p) => Math.max(p.income, p.expense, p.net)))

  return {
    points,
    income: incomeTotal,
    expense: expenseTotal,
    net,
    yMin,
    yMax,
    currency: displayCurrencyForFilter(currencyTab),
    granularity,
    mode:
      granularity === 'month'
        ? 'calendar'
        : granularity === 'week' || granularity === 'day'
          ? 'diverge'
          : 'bar',
  }
}
