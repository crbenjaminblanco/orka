export function getItemDate(item, { byPayDate = false } = {}) {
  if (byPayDate) {
    return item?.fecha_pago || item?.fecha_emision || item?.fecha_hora || null
  }
  return item?.fecha_emision || item?.fecha_pago || item?.fecha_hora || null
}

export function getQuarter(month) {
  return Math.ceil(month / 3)
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** Parse YYYY-MM-DD (or ISO datetime) as local calendar date — avoids UTC timezone shifts. */
export function parseLocalDate(isoString) {
  if (!isoString) return null
  const match = String(isoString).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!year || !month || !day) return null
  return startOfDay(new Date(year, month - 1, day))
}

export function getISOWeek(date) {
  const d = startOfDay(date)
  const dayNum = d.getDay() || 7
  d.setDate(d.getDate() + 4 - dayNum)
  const weekYear = d.getFullYear()
  const week1Monday = getISOWeekRange(weekYear, 1).start
  const diffDays = Math.round((d - week1Monday) / 86400000)
  return Math.floor(diffDays / 7) + 1
}

export function getISOWeekYear(date) {
  const d = startOfDay(date)
  const dayNum = d.getDay() || 7
  d.setDate(d.getDate() + 4 - dayNum)
  return d.getFullYear()
}

export function getISOWeekRange(weekYear, week) {
  const jan4 = startOfDay(new Date(weekYear, 0, 4))
  const dayNum = jan4.getDay() || 7
  const monday = new Date(jan4)
  monday.setDate(jan4.getDate() - dayNum + 1 + (week - 1) * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { start: startOfDay(monday), end: startOfDay(sunday) }
}

export function parseDateParts(isoString) {
  const date = parseLocalDate(isoString)
  if (!date || Number.isNaN(date.getTime())) return null
  const month = date.getMonth() + 1
  return {
    year: date.getFullYear(),
    month,
    day: date.getDate(),
    quarter: getQuarter(month),
    week: getISOWeek(date),
    weekYear: getISOWeekYear(date),
  }
}

export function matchesPeriod(isoString, filter) {
  const parts = parseDateParts(isoString)
  if (!parts) return false

  switch (filter.granularity) {
    case 'day':
      return (
        parts.year === filter.year &&
        parts.month === filter.month &&
        parts.day === filter.day
      )
    case 'week':
      return parts.weekYear === filter.weekYear && parts.week === filter.week
    case 'month':
      return parts.year === filter.year && parts.month === filter.month
    case 'quarter':
      return parts.year === filter.year && parts.quarter === filter.quarter
    case 'year':
      return parts.year === filter.year
    default:
      return false
  }
}

export function filterByPeriod(items, filter) {
  return items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => matchesPeriod(getItemDate(item), filter))
    .map(({ item, index }) => ({ ...item, _originalIndex: index }))
}

export function getDefaultFilter(date = new Date()) {
  const d = startOfDay(date)
  const month = d.getMonth() + 1
  return normalizeFilter({
    granularity: 'month',
    year: d.getFullYear(),
    month,
    day: d.getDate(),
    week: getISOWeek(d),
    weekYear: getISOWeekYear(d),
    quarter: getQuarter(month),
  })
}

export function normalizeFilter(raw) {
  const year = Number(raw.year)
  const month = Number(raw.month)
  const day = Number(raw.day)
  const week = Number(raw.week)
  const weekYear = Number(raw.weekYear ?? raw.year)
  const quarter = Number(raw.quarter)
  const granularity = raw.granularity ?? 'month'

  const safeMonth = Number.isFinite(month) && month >= 1 && month <= 12
    ? month
    : new Date().getMonth() + 1
  const safeYear = Number.isFinite(year) ? year : new Date().getFullYear()
  const safeDay = Number.isFinite(day) && day >= 1 && day <= 31
    ? day
    : new Date().getDate()
  const safeQuarter = Number.isFinite(quarter) && quarter >= 1 && quarter <= 4
    ? quarter
    : getQuarter(safeMonth)
  const safeWeek = Number.isFinite(week) && week >= 1 && week <= 53 ? week : 1
  const safeWeekYear = Number.isFinite(weekYear) ? weekYear : safeYear

  if (granularity === 'week') {
    const { start } = getISOWeekRange(safeWeekYear, safeWeek)
    const d = startOfDay(start)
    const weekMonth = d.getMonth() + 1
    return {
      granularity: 'week',
      year: d.getFullYear(),
      month: weekMonth,
      day: d.getDate(),
      week: getISOWeek(d),
      weekYear: getISOWeekYear(d),
      quarter: getQuarter(weekMonth),
    }
  }

  const anchor = startOfDay(new Date(safeYear, safeMonth - 1, safeDay))

  return {
    granularity,
    year: safeYear,
    month: safeMonth,
    day: safeDay,
    week: getISOWeek(anchor),
    weekYear: getISOWeekYear(anchor),
    quarter: safeQuarter,
  }
}

export function getAnchorDate(filter) {
  switch (filter.granularity) {
    case 'day':
      return startOfDay(new Date(filter.year, filter.month - 1, filter.day))
    case 'week': {
      const { start } = getISOWeekRange(filter.weekYear, filter.week)
      return start
    }
    case 'month': {
      const maxDay = new Date(filter.year, filter.month, 0).getDate()
      const day = Math.min(filter.day, maxDay)
      return startOfDay(new Date(filter.year, filter.month - 1, day))
    }
    case 'quarter': {
      const quarterMonth = (filter.quarter - 1) * 3 + 1
      const maxDay = new Date(filter.year, quarterMonth + 1, 0).getDate()
      const day = Math.min(filter.day, maxDay)
      return startOfDay(new Date(filter.year, quarterMonth - 1, day))
    }
    case 'year': {
      const maxDay = new Date(filter.year, filter.month, 0).getDate()
      const day = Math.min(filter.day, maxDay)
      return startOfDay(new Date(filter.year, filter.month - 1, day))
    }
    default:
      return startOfDay(new Date())
  }
}

/** Date to keep when switching Día/Semana/Mes/… Prefer today if it still falls in the period. */
export function dateForGranularitySwitch(filter, nextGranularity, now = new Date()) {
  const today = startOfDay(now)
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T00:00:00`
  if (matchesPeriod(iso, filter)) return today

  if (filter.granularity === 'week') {
    const { start } = getISOWeekRange(filter.weekYear, filter.week)
    const aligned = startOfDay(start)
    aligned.setDate(aligned.getDate() + ((today.getDay() + 6) % 7))
    return aligned
  }

  return getAnchorDate(filter)
}

export function toFilterFromDate(date, granularity) {
  const d = startOfDay(date)
  const month = d.getMonth() + 1
  const calendarYear = d.getFullYear()
  const week = getISOWeek(d)
  const weekYear = getISOWeekYear(d)

  return normalizeFilter({
    granularity,
    year: calendarYear,
    month,
    day: d.getDate(),
    week,
    weekYear,
    quarter: getQuarter(month),
  })
}

export function clampMonth(year, month) {
  let m = month
  let y = year
  while (m < 1) {
    m += 12
    y -= 1
  }
  while (m > 12) {
    m -= 12
    y += 1
  }
  return { year: y, month: m }
}

export function shiftDay(year, month, day, delta) {
  const d = new Date(year, month - 1, day + delta)
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
  }
}

export function shiftMonth(year, month, delta) {
  return clampMonth(year, month + delta)
}

export function shiftWeek(weekYear, week, delta) {
  const { start } = getISOWeekRange(weekYear, week)
  start.setDate(start.getDate() + delta * 7)
  return {
    weekYear: getISOWeekYear(start),
    week: getISOWeek(start),
  }
}

export function shiftQuarter(year, quarter, delta) {
  let q = quarter + delta
  let y = year
  while (q < 1) {
    q += 4
    y -= 1
  }
  while (q > 4) {
    q -= 4
    y += 1
  }
  return { year: y, quarter: q }
}

export function getMonthsMatchingFilter(filter) {
  switch (filter.granularity) {
    case 'day':
    case 'month':
      return [{ year: filter.year, month: filter.month }]
    case 'quarter': {
      const startMonth = (filter.quarter - 1) * 3 + 1
      return [0, 1, 2].map((offset) => ({
        year: filter.year,
        month: startMonth + offset,
      }))
    }
    case 'year':
      return Array.from({ length: 12 }, (_, index) => ({
        year: filter.year,
        month: index + 1,
      }))
    case 'week': {
      const { start, end } = getISOWeekRange(filter.weekYear, filter.week)
      const months = new Map()
      for (const date of [start, end]) {
        const key = `${date.getFullYear()}-${date.getMonth() + 1}`
        months.set(key, { year: date.getFullYear(), month: date.getMonth() + 1 })
      }
      return [...months.values()]
    }
    default:
      return []
  }
}

export function formatPeriodLabel(filter, locale, t) {
  switch (filter.granularity) {
    case 'day': {
      const date = new Date(filter.year, filter.month - 1, filter.day)
      return new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date)
    }
    case 'week': {
      const { start, end } = getISOWeekRange(filter.weekYear, filter.week)
      const startLabel = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
      }).format(start)
      const endLabel = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(end)
      return t('filter.weekRange', {
        start: startLabel,
        end: endLabel,
      })
    }
    case 'month': {
      const date = new Date(filter.year, filter.month - 1, 1)
      return new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
      }).format(date)
    }
    case 'quarter':
      return t('filter.quarterLabel', {
        quarter: filter.quarter,
        year: filter.year,
      })
    case 'year':
      return String(filter.year)
    default:
      return ''
  }
}

export function getFilterSnapshot(filter) {
  return {
    version: 3,
    granularity: filter.granularity,
    year: filter.year,
    month: filter.month,
    day: filter.day,
    week: filter.week,
    weekYear: filter.weekYear,
    quarter: filter.quarter,
  }
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function toDayKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function toMonthKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`
}

function eachDay(start, end) {
  const days = []
  const cursor = startOfDay(start)
  const last = startOfDay(end)
  while (cursor.getTime() <= last.getTime()) {
    days.push(startOfDay(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

/**
 * X-axis buckets for a period cartesian chart.
 * Day/week/month → one point per calendar day.
 * Quarter/year → one point per month.
 */
export function getPeriodAxisBuckets(filter, locale = 'es-CR') {
  const granularity = filter?.granularity || 'month'
  const dayFmt = new Intl.DateTimeFormat(locale, { day: 'numeric' })
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' })

  if (granularity === 'year') {
    return Array.from({ length: 12 }, (_, index) => {
      const date = startOfDay(new Date(filter.year, index, 1))
      return { key: toMonthKey(date), label: monthFmt.format(date), date }
    })
  }

  if (granularity === 'quarter') {
    const startMonth = (Number(filter.quarter) - 1) * 3
    return [0, 1, 2].map((offset) => {
      const date = startOfDay(new Date(filter.year, startMonth + offset, 1))
      return { key: toMonthKey(date), label: monthFmt.format(date), date }
    })
  }

  let start
  let end
  if (granularity === 'week') {
    const range = getISOWeekRange(filter.weekYear, filter.week)
    start = range.start
    end = range.end
  } else if (granularity === 'day') {
    start = startOfDay(new Date(filter.year, filter.month - 1, filter.day))
    end = start
  } else {
    start = startOfDay(new Date(filter.year, filter.month - 1, 1))
    end = startOfDay(new Date(filter.year, filter.month, 0))
  }

  return eachDay(start, end).map((date) => {
    const weekday = weekdayFmt.format(date).replace(/\.$/, '')
    const label =
      granularity === 'week' || granularity === 'day'
        ? weekday
        : dayFmt.format(date)
    return { key: toDayKey(date), label, date }
  })
}

/** Map an item to the axis bucket key for the current period granularity. */
export function itemPeriodAxisKey(item, granularity = 'month', { byPayDate = false } = {}) {
  const date = parseLocalDate(getItemDate(item, { byPayDate }))
  if (!date) return null
  if (granularity === 'year' || granularity === 'quarter') return toMonthKey(date)
  return toDayKey(date)
}

export function filterItemsByAxisKey(
  items,
  key,
  granularity = 'month',
  { byPayDate = false } = {},
) {
  if (!key) return items || []
  return (items || []).filter(
    (item) => itemPeriodAxisKey(item, granularity, { byPayDate }) === key,
  )
}
