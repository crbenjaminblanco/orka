<template>
  <ion-popover
    class="period-picker-popover"
    :is-open="isOpen"
    :trigger="triggerId"
    :show-backdrop="true"
    side="bottom"
    alignment="center"
    @didDismiss="emit('update:isOpen', false)"
  >
    <div class="period-picker">
      <header class="period-picker__head">
        <div class="period-picker__titles">
          <p class="period-picker__kicker">{{ t('filter.pickPeriod') }}</p>
          <p class="period-picker__mode">{{ granularityLabel }}</p>
        </div>
        <button type="button" class="period-picker__today" @click="goToday">
          {{ todayLabel }}
        </button>
      </header>

      <!-- Day: custom calendar -->
      <div v-if="filter.granularity === 'day'" class="period-picker__panel">
        <div class="period-picker__nav">
          <button
            type="button"
            class="period-picker__nav-btn"
            :aria-label="t('filter.prev')"
            @click="shiftCalendarMonth(-1)"
          >
            <ion-icon :icon="chevronBackOutline" aria-hidden="true" />
          </button>
          <span class="period-picker__nav-label">{{ calendarMonthLabel }}</span>
          <button
            type="button"
            class="period-picker__nav-btn"
            :aria-label="t('filter.next')"
            @click="shiftCalendarMonth(1)"
          >
            <ion-icon :icon="chevronForwardOutline" aria-hidden="true" />
          </button>
        </div>

        <div class="period-picker__weekdays" aria-hidden="true">
          <span v-for="wd in weekdayLabels" :key="wd" class="period-picker__weekday">{{ wd }}</span>
        </div>

        <div class="period-picker__days" role="grid">
          <button
            v-for="cell in dayCells"
            :key="cell.key"
            type="button"
            class="period-picker__day"
            :class="{
              'period-picker__day--muted': !cell.inMonth,
              'period-picker__day--today': cell.isToday,
              'period-picker__day--active': cell.isActive,
            }"
            :aria-label="cell.aria"
            :aria-current="cell.isActive ? 'date' : undefined"
            @click="pickDate(cell.date)"
          >
            {{ cell.day }}
          </button>
        </div>
      </div>

      <!-- Week -->
      <div v-else-if="filter.granularity === 'week'" class="period-picker__list">
        <button
          v-for="opt in weekOptions"
          :key="opt.key"
          type="button"
          class="period-picker__option"
          :class="{ 'period-picker__option--active': opt.active }"
          @click="pickDate(opt.date)"
        >
          <span class="period-picker__option-body">
            <span class="period-picker__option-label">{{ opt.label }}</span>
            <span v-if="opt.hint" class="period-picker__option-hint">{{ opt.hint }}</span>
          </span>
          <ion-icon
            v-if="opt.active"
            class="period-picker__check"
            :icon="checkmarkOutline"
            aria-hidden="true"
          />
        </button>
      </div>

      <!-- Month -->
      <div v-else-if="filter.granularity === 'month'" class="period-picker__panel">
        <div class="period-picker__nav">
          <button
            type="button"
            class="period-picker__nav-btn"
            :aria-label="t('filter.prev')"
            @click="shiftPickerYear(-1)"
          >
            <ion-icon :icon="chevronBackOutline" aria-hidden="true" />
          </button>
          <span class="period-picker__nav-label">{{ pickerYear }}</span>
          <button
            type="button"
            class="period-picker__nav-btn"
            :aria-label="t('filter.next')"
            @click="shiftPickerYear(1)"
          >
            <ion-icon :icon="chevronForwardOutline" aria-hidden="true" />
          </button>
        </div>
        <div class="period-picker__grid period-picker__grid--months">
          <button
            v-for="m in 12"
            :key="m"
            type="button"
            class="period-picker__chip"
            :class="{ 'period-picker__chip--active': isActiveMonth(m) }"
            @click="pickMonth(m)"
          >
            {{ monthShort(m) }}
          </button>
        </div>
      </div>

      <!-- Quarter -->
      <div v-else-if="filter.granularity === 'quarter'" class="period-picker__panel">
        <div class="period-picker__nav">
          <button
            type="button"
            class="period-picker__nav-btn"
            :aria-label="t('filter.prev')"
            @click="shiftPickerYear(-1)"
          >
            <ion-icon :icon="chevronBackOutline" aria-hidden="true" />
          </button>
          <span class="period-picker__nav-label">{{ pickerYear }}</span>
          <button
            type="button"
            class="period-picker__nav-btn"
            :aria-label="t('filter.next')"
            @click="shiftPickerYear(1)"
          >
            <ion-icon :icon="chevronForwardOutline" aria-hidden="true" />
          </button>
        </div>
        <div class="period-picker__grid period-picker__grid--quarters">
          <button
            v-for="q in 4"
            :key="q"
            type="button"
            class="period-picker__chip period-picker__chip--wide"
            :class="{ 'period-picker__chip--active': isActiveQuarter(q) }"
            @click="pickQuarter(q)"
          >
            <span class="period-picker__chip-title">{{ t('filter.quarterShort', { quarter: q }) }}</span>
            <span class="period-picker__chip-hint">{{ quarterRangeHint(q) }}</span>
          </button>
        </div>
      </div>

      <!-- Year -->
      <div v-else class="period-picker__list period-picker__list--years">
        <button
          v-for="y in yearOptions"
          :key="y"
          type="button"
          class="period-picker__option"
          :class="{ 'period-picker__option--active': y === filter.year }"
          @click="pickYear(y)"
        >
          <span class="period-picker__option-label">{{ y }}</span>
          <ion-icon
            v-if="y === filter.year"
            class="period-picker__check"
            :icon="checkmarkOutline"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </ion-popover>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonPopover, IonIcon } from '@ionic/vue'
import {
  checkmarkOutline,
  chevronBackOutline,
  chevronForwardOutline,
} from 'ionicons/icons'
import { usePeriodFilter } from '@/composables/usePeriodFilter'
import {
  formatPeriodLabel,
  getAnchorDate,
  toFilterFromDate,
} from '@/utils/dateFilter'

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  triggerId: { type: String, required: true },
})

const emit = defineEmits(['update:isOpen'])

const { t, locale } = useI18n()
const { filter, setFromDate } = usePeriodFilter()

const pickerYear = ref(filter.year)
const calendarCursor = ref(new Date(filter.year, (filter.month || 1) - 1, 1))

watch(
  () => [props.isOpen, filter.year, filter.month, filter.day, filter.granularity],
  () => {
    if (!props.isOpen) return
    pickerYear.value = filter.year
    calendarCursor.value = new Date(filter.year, (filter.month || 1) - 1, 1)
  },
)

const granularityLabel = computed(() => t(`filter.${filter.granularity}`))

const todayLabel = computed(() => {
  const map = {
    day: 'filter.jumpToday',
    week: 'filter.jumpThisWeek',
    month: 'filter.jumpThisMonth',
    quarter: 'filter.jumpThisQuarter',
    year: 'filter.jumpThisYear',
  }
  return t(map[filter.granularity] || 'filter.jumpToday')
})

const weekdayLabels = computed(() => {
  const formatter = new Intl.DateTimeFormat(locale.value, { weekday: 'narrow' })
  // Monday-first to match ISO weeks
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(2024, 0, 1 + i) // Mon Jan 1 2024
    return formatter.format(d)
  })
})

const calendarMonthLabel = computed(() =>
  new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' }).format(
    calendarCursor.value,
  ),
)

const dayCells = computed(() => {
  const year = calendarCursor.value.getFullYear()
  const month = calendarCursor.value.getMonth()
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7 // Monday = 0
  const gridStart = new Date(year, month, 1 - startOffset)
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`
  const activeKey = `${filter.year}-${(filter.month || 1) - 1}-${filter.day || 1}`
  const dayFmt = new Intl.DateTimeFormat(locale.value, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + i)
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    return {
      key: `${key}-${i}`,
      date,
      day: date.getDate(),
      inMonth: date.getMonth() === month,
      isToday: key === todayKey,
      isActive: key === activeKey,
      aria: dayFmt.format(date),
    }
  })
})

const weekOptions = computed(() => {
  const center = getAnchorDate(filter)
  const now = toFilterFromDate(new Date(), 'week')
  const opts = []
  for (let i = -6; i <= 6; i += 1) {
    const date = new Date(center)
    date.setDate(center.getDate() + i * 7)
    const f = toFilterFromDate(date, 'week')
    const isCurrent = f.weekYear === now.weekYear && f.week === now.week
    opts.push({
      key: `${f.weekYear}-W${f.week}`,
      label: formatPeriodLabel(f, locale.value, t),
      hint: isCurrent ? t('filter.jumpThisWeek') : '',
      date,
      active: f.weekYear === filter.weekYear && f.week === filter.week,
    })
  }
  return opts
})

const yearOptions = computed(() => {
  const nowY = new Date().getFullYear()
  const center = filter.year || nowY
  const start = Math.min(center - 4, nowY - 2)
  const end = Math.max(center + 2, nowY + 1)
  const years = []
  for (let y = end; y >= start; y -= 1) years.push(y)
  return years
})

function monthShort(month) {
  return new Intl.DateTimeFormat(locale.value, { month: 'short' }).format(
    new Date(pickerYear.value, month - 1, 1),
  )
}

function quarterRangeHint(quarter) {
  const startMonth = (quarter - 1) * 3
  const endMonth = startMonth + 2
  const fmt = new Intl.DateTimeFormat(locale.value, { month: 'short' })
  const a = fmt.format(new Date(pickerYear.value, startMonth, 1))
  const b = fmt.format(new Date(pickerYear.value, endMonth, 1))
  return `${a} – ${b}`
}

function isActiveMonth(month) {
  return filter.year === pickerYear.value && filter.month === month
}

function isActiveQuarter(quarter) {
  return filter.year === pickerYear.value && filter.quarter === quarter
}

function shiftPickerYear(delta) {
  pickerYear.value += delta
}

function shiftCalendarMonth(delta) {
  const next = new Date(calendarCursor.value)
  next.setMonth(next.getMonth() + delta)
  calendarCursor.value = next
}

function close() {
  emit('update:isOpen', false)
}

function goToday() {
  setFromDate(new Date())
  close()
}

function pickDate(date) {
  setFromDate(date)
  close()
}

function pickMonth(month) {
  const day = Math.min(filter.day || 1, new Date(pickerYear.value, month, 0).getDate())
  pickDate(new Date(pickerYear.value, month - 1, day))
}

function pickQuarter(quarter) {
  pickDate(new Date(pickerYear.value, (quarter - 1) * 3, 1))
}

function pickYear(year) {
  const month = filter.month || 1
  const day = Math.min(filter.day || 1, new Date(year, month, 0).getDate())
  pickDate(new Date(year, month - 1, day))
}
</script>

<style scoped>
.period-picker {
  box-sizing: border-box;
  width: min(19.5rem, 92vw);
  padding: 14px 14px 16px;
  background: var(--color-bg-elevated);
  color: var(--color-text);
  font-family: var(--font-family-ui);
}

.period-picker__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.period-picker__titles {
  min-width: 0;
}

.period-picker__kicker {
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.period-picker__mode {
  margin: 2px 0 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  text-transform: capitalize;
}

.period-picker__today {
  appearance: none;
  flex-shrink: 0;
  border: 1px solid color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  background: var(--color-primary-muted);
  color: var(--color-primary);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  padding: 7px 12px;
  border-radius: var(--radius-full);
  cursor: pointer;
  white-space: nowrap;
}

.period-picker__today:hover {
  background: color-mix(in srgb, var(--color-primary-muted) 70%, var(--color-bg-elevated));
}

.period-picker__panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.period-picker__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.period-picker__nav-label {
  flex: 1;
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  text-transform: capitalize;
  color: var(--color-text);
  min-width: 0;
}

.period-picker__nav-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-bg-muted);
  color: var(--color-text-secondary);
  font-size: 1rem;
  cursor: pointer;
  flex-shrink: 0;
}

.period-picker__nav-btn:hover {
  color: var(--color-primary);
  border-color: color-mix(in srgb, var(--color-primary) 30%, var(--color-border));
  background: var(--color-primary-muted);
}

.period-picker__weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  padding: 0 2px;
}

.period-picker__weekday {
  text-align: center;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  line-height: 1;
  padding-bottom: 2px;
}

.period-picker__days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.period-picker__day {
  appearance: none;
  aspect-ratio: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  min-height: 2.25rem;
  padding: 0;
}

.period-picker__day:hover {
  background: var(--color-bg-muted);
}

.period-picker__day--muted {
  color: var(--color-text-muted);
  opacity: 0.55;
}

.period-picker__day--today:not(.period-picker__day--active) {
  border-color: color-mix(in srgb, var(--color-accent) 45%, var(--color-border));
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

.period-picker__day--active {
  background: var(--color-primary);
  color: var(--color-text-inverse);
  font-weight: var(--font-weight-bold);
  box-shadow: var(--shadow-sm);
}

.period-picker__day--active:hover {
  background: var(--color-primary-hover);
}

.period-picker__grid {
  display: grid;
  gap: 8px;
}

.period-picker__grid--months {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.period-picker__grid--quarters {
  grid-template-columns: 1fr 1fr;
}

.period-picker__chip {
  appearance: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-muted);
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-transform: capitalize;
  min-height: 2.75rem;
  padding: 10px 8px;
  border-radius: var(--radius-md);
  cursor: pointer;
}

.period-picker__chip:hover {
  border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  color: var(--color-primary);
}

.period-picker__chip--wide {
  min-height: 3.5rem;
  align-items: flex-start;
  text-align: left;
  padding: 12px;
}

.period-picker__chip-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: inherit;
}

.period-picker__chip-hint {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  text-transform: capitalize;
}

.period-picker__chip--active {
  background: var(--color-primary-muted);
  border-color: color-mix(in srgb, var(--color-primary) 40%, var(--color-border));
  color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

.period-picker__chip--active .period-picker__chip-hint {
  color: color-mix(in srgb, var(--color-primary) 70%, var(--color-text-muted));
}

.period-picker__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 17rem;
  overflow: auto;
  margin: 0 -4px;
  padding: 0 4px;
}

.period-picker__option {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  text-align: left;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  min-height: 2.75rem;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
}

.period-picker__option-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.period-picker__option-label {
  font-weight: var(--font-weight-medium);
  text-transform: capitalize;
}

.period-picker__option-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.period-picker__option:hover,
.period-picker__option:focus-visible {
  background: var(--color-bg-muted);
}

.period-picker__option--active {
  background: var(--color-primary-muted);
  border-color: color-mix(in srgb, var(--color-primary) 28%, transparent);
  color: var(--color-primary);
}

.period-picker__option--active .period-picker__option-label {
  font-weight: var(--font-weight-semibold);
}

.period-picker__check {
  flex-shrink: 0;
  font-size: 1rem;
  color: var(--color-primary);
}

@media (prefers-reduced-motion: reduce) {
  .period-picker__day,
  .period-picker__chip,
  .period-picker__option,
  .period-picker__nav-btn,
  .period-picker__today {
    transition: none;
  }
}
</style>

<style>
ion-popover.period-picker-popover {
  --width: min(19.5rem, 92vw);
  --max-width: 92vw;
  --box-shadow: var(--shadow-md);
  --backdrop-opacity: 0.28;
}

ion-popover.period-picker-popover::part(content) {
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-md);
  overflow: hidden;
  background: var(--color-bg-elevated);
}
</style>
