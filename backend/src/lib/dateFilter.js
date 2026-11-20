export function getItemDate(item) {
  return item.fecha_emision || item.fecha_pago || item.fecha_hora || null
}

export function getQuarter(month) {
  return Math.ceil(month / 3)
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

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

export function getISOWeekRange(weekYear, week) {
  const jan4 = startOfDay(new Date(weekYear, 0, 4))
  const dayNum = jan4.getDay() || 7
  const monday = new Date(jan4)
  monday.setDate(jan4.getDate() - dayNum + 1 + (week - 1) * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { start: startOfDay(monday), end: startOfDay(sunday) }
}

export function getISOWeek(date) {
  const d = startOfDay(date)
  const dayNum = d.getDay() || 7
  d.setDate(d.getDate() + 4 - dayNum)
  const weekYear = d.getFullYear()
  const week1Monday = getISOWeekRange(weekYear, 1).start
  const diffDays = Math.round((d.getTime() - week1Monday.getTime()) / 86400000)
  return Math.floor(diffDays / 7) + 1
}

export function getISOWeekYear(date) {
  const d = startOfDay(date)
  const dayNum = d.getDay() || 7
  d.setDate(d.getDate() + 4 - dayNum)
  return d.getFullYear()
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
    case 'all':
      return true
    case 'day':
      return parts.year === filter.year && parts.month === filter.month && parts.day === filter.day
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

  const safeMonth = Number.isFinite(month) && month >= 1 && month <= 12 ? month : new Date().getMonth() + 1
  const safeYear = Number.isFinite(year) ? year : new Date().getFullYear()
  const safeDay = Number.isFinite(day) && day >= 1 && day <= 31 ? day : new Date().getDate()
  const safeQuarter = Number.isFinite(quarter) && quarter >= 1 && quarter <= 4 ? quarter : getQuarter(safeMonth)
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

  if (granularity === 'all') {
    const today = startOfDay(new Date())
    const month = today.getMonth() + 1
    return {
      granularity: 'all',
      year: today.getFullYear(),
      month,
      day: today.getDate(),
      week: getISOWeek(today),
      weekYear: getISOWeekYear(today),
      quarter: getQuarter(month),
      /** Inclusive floor year for recurring expansion / salary months. */
      fromYear: Number.isFinite(Number(raw.fromYear)) ? Number(raw.fromYear) : 2020,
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
    case 'all':
      return startOfDay(new Date())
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

export function toFilterFromDate(date, granularity) {
  const d = startOfDay(date)
  const month = d.getMonth() + 1
  return normalizeFilter({
    granularity,
    year: d.getFullYear(),
    month,
    day: d.getDate(),
    week: getISOWeek(d),
    weekYear: getISOWeekYear(d),
    quarter: getQuarter(month),
  })
}

export function getMonthsMatchingFilter(filter) {
  switch (filter.granularity) {
    case 'all': {
      const fromYear = Number.isFinite(Number(filter.fromYear)) ? Number(filter.fromYear) : 2020
      const today = startOfDay(new Date())
      const endYear = today.getFullYear()
      const endMonth = today.getMonth() + 1
      const months = []
      for (let year = fromYear; year <= endYear; year += 1) {
        const lastMonth = year === endYear ? endMonth : 12
        for (let month = 1; month <= lastMonth; month += 1) {
          months.push({ year, month })
        }
      }
      return months
    }
    case 'day':
    case 'month':
      return [{ year: filter.year, month: filter.month }]
    case 'quarter': {
      const startMonth = (filter.quarter - 1) * 3 + 1
      return [0, 1, 2].map((offset) => ({ year: filter.year, month: startMonth + offset }))
    }
    case 'year':
      return Array.from({ length: 12 }, (_, index) => ({ year: filter.year, month: index + 1 }))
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

const MONTH_LABELS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** Human-readable period for AI context / UI copy (Spanish, title case). */
export function describePeriodFilter(filter, locale = 'es') {
  if (!filter?.granularity) return 'Periodo'
  const year = filter.year
  const monthName = MONTH_LABELS_ES[(Number(filter.month) || 1) - 1] || ''
  const monthLabel = monthName ? monthName.charAt(0).toUpperCase() + monthName.slice(1) : ''

  if (locale === 'en') {
    const enMonths = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ]
    const m = enMonths[(Number(filter.month) || 1) - 1] || ''
    switch (filter.granularity) {
      case 'all':
        return 'All history'
      case 'year':
        return String(year)
      case 'quarter':
        return `Q${filter.quarter} ${year}`
      case 'month':
        return `${m} ${year}`
      case 'week':
        return `Week ${filter.week}, ${filter.weekYear}`
      case 'day':
        return `${m} ${filter.day}, ${year}`
      default:
        return 'Period'
    }
  }

  switch (filter.granularity) {
    case 'all':
      return 'Todo el historial'
    case 'year':
      return String(year)
    case 'quarter':
      return `T${filter.quarter} ${year}`
    case 'month':
      return `${monthLabel} ${year}`
    case 'week':
      return `Semana ${filter.week}, ${filter.weekYear}`
    case 'day':
      return `${filter.day} ${monthLabel} ${year}`
    default:
      return 'Periodo'
  }
}
