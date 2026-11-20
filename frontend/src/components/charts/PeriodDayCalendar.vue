<template>
  <div class="period-day-cal">
    <p class="period-day-cal__legend">
      <span class="period-day-cal__swatch period-day-cal__swatch--in" />
      {{ t('charts.periodAxis.seriesIn') }}
      <span class="period-day-cal__swatch period-day-cal__swatch--out" />
      {{ t('charts.periodAxis.seriesOut') }}
    </p>

    <div class="period-day-cal__weekdays" aria-hidden="true">
      <span v-for="wd in weekdayLabels" :key="wd">{{ wd }}</span>
    </div>

    <div class="period-day-cal__grid" role="grid" :aria-label="t('charts.periodAxis.calendarAria')">
      <template v-for="cell in cells" :key="cell.key">
        <span
          v-if="cell.pad"
          class="period-day-cal__pad"
          aria-hidden="true"
        />
        <button
          v-else
          type="button"
          class="period-day-cal__day"
          :class="{
            'period-day-cal__day--today': cell.isToday,
            'period-day-cal__day--active': cell.key === selectedKey,
            'period-day-cal__day--quiet': !cell.hasFlow,
          }"
          :aria-label="cell.aria"
          :aria-pressed="cell.key === selectedKey"
          @click="selectDay(cell.key)"
        >
          <span class="period-day-cal__num">{{ cell.day }}</span>
          <span v-if="cell.hasFlow" class="period-day-cal__bars" aria-hidden="true">
          <span
            v-if="cell.inPct"
            class="period-day-cal__bar period-day-cal__bar--in"
            :style="{ width: `${cell.inPct}%` }"
          />
          <span
            v-if="cell.outPct"
            class="period-day-cal__bar period-day-cal__bar--out"
            :style="{ width: `${cell.outPct}%` }"
          />
          </span>
        </button>
      </template>
    </div>

    <button
      v-if="selected"
      type="button"
      class="period-day-cal__caption"
      @click="selectDay(selectedKey)"
    >
      <span class="period-day-cal__caption-date">{{ selected.label }}</span>
      <span class="period-day-cal__caption-row">
        <span class="period-day-cal__dot period-day-cal__dot--in" />
        {{ t('charts.periodAxis.seriesIn') }}
        <span class="font-mono-amount">{{ formatAmountCompact(selected.income, currency) }}</span>
      </span>
      <span class="period-day-cal__caption-row">
        <span class="period-day-cal__dot period-day-cal__dot--out" />
        {{ t('charts.periodAxis.seriesOut') }}
        <span class="font-mono-amount">{{ formatAmountCompact(selected.expense, currency) }}</span>
      </span>
    </button>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatAmountCompact } from '@/utils/format'

const props = defineProps({
  points: { type: Array, default: () => [] },
  currency: { type: String, default: 'CRC' },
})

const emit = defineEmits(['select'])
const { t, locale } = useI18n()
const selectedKey = ref('')

const weekdayLabels = computed(() => {
  const formatter = new Intl.DateTimeFormat(locale.value, { weekday: 'narrow' })
  return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(2024, 0, 1 + i)))
})

const peak = computed(() => {
  let max = 0
  for (const point of props.points) {
    max = Math.max(max, Number(point.income) || 0, Number(point.expense) || 0)
  }
  return max || 1
})

const cells = computed(() => {
  const points = props.points
  if (!points.length) return []

  const first = points[0].date
  const pad = first ? (first.getDay() + 6) % 7 : 0
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const dayFmt = new Intl.DateTimeFormat(locale.value, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const scale = peak.value

  const leading = Array.from({ length: pad }, (_, i) => ({
    key: `pad-${i}`,
    pad: true,
  }))

  const days = points.map((point) => {
    const income = Number(point.income) || 0
    const expense = Number(point.expense) || 0
    const hasFlow = income > 0 || expense > 0
    const date = point.date
    return {
      key: point.key,
      pad: false,
      day: date.getDate(),
      isToday: point.key === todayKey,
      hasFlow,
      income,
      expense,
      inPct: income > 0 ? Math.max(10, Math.round((income / scale) * 100)) : 0,
      outPct: expense > 0 ? Math.max(10, Math.round((expense / scale) * 100)) : 0,
      aria: hasFlow
        ? `${dayFmt.format(date)}. ${t('charts.periodAxis.seriesIn')} ${formatAmountCompact(income, props.currency)}, ${t('charts.periodAxis.seriesOut')} ${formatAmountCompact(expense, props.currency)}`
        : dayFmt.format(date),
    }
  })

  return [...leading, ...days]
})

const selected = computed(() => {
  const point = props.points.find((item) => item.key === selectedKey.value)
  if (!point) return null
  const label = new Intl.DateTimeFormat(locale.value, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(point.date)
  return {
    label,
    income: Number(point.income) || 0,
    expense: Number(point.expense) || 0,
  }
})

function pickDefaultKey(list) {
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  if (list.some((point) => point.key === todayKey)) return todayKey
  let best = list[0]?.key || ''
  let bestAmt = 0
  for (const point of list) {
    const amt = (Number(point.income) || 0) + (Number(point.expense) || 0)
    if (amt > bestAmt) {
      bestAmt = amt
      best = point.key
    }
  }
  return best
}

function selectDay(key) {
  if (!key) return
  selectedKey.value = key
  const point = props.points.find((item) => item.key === key)
  emit('select', {
    key,
    date: point?.date || null,
    hasFlow: Boolean((Number(point?.income) || 0) + (Number(point?.expense) || 0)),
  })
}

watch(
  () => props.points,
  (list) => {
    selectedKey.value = pickDefaultKey(list || [])
  },
  { immediate: true },
)
</script>

<style scoped>
.period-day-cal {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.period-day-cal__legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.period-day-cal__swatch,
.period-day-cal__dot {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.period-day-cal__swatch--in,
.period-day-cal__dot--in {
  background: var(--color-income);
}

.period-day-cal__swatch--out,
.period-day-cal__dot--out {
  background: var(--color-expense);
}

.period-day-cal__weekdays,
.period-day-cal__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.period-day-cal__weekdays span {
  text-align: center;
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.period-day-cal__pad {
  min-height: 3.25rem;
}

.period-day-cal__day {
  appearance: none;
  box-sizing: border-box;
  min-height: 3.25rem;
  min-width: 0;
  padding: 4px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  border: 1px solid color-mix(in srgb, var(--color-border-subtle) 80%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--color-bg-muted) 55%, var(--color-bg-elevated));
  color: inherit;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.period-day-cal__day--quiet {
  background: transparent;
}

.period-day-cal__day--today {
  border-color: color-mix(in srgb, var(--color-primary) 45%, var(--color-border));
}

@media (hover: hover) and (pointer: fine) {
  .period-day-cal__day:hover {
    border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
    background: color-mix(in srgb, var(--color-primary-muted) 35%, var(--color-bg-elevated));
  }
}

.period-day-cal__day--active {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary-muted) 55%, var(--color-bg-elevated));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-primary) 20%, transparent);
}

.period-day-cal__num {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  line-height: 1;
  text-align: left;
  color: var(--color-text-secondary);
}

.period-day-cal__bars {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: auto;
}

.period-day-cal__bar {
  display: block;
  height: 4px;
  max-width: 100%;
  border-radius: var(--radius-full);
}

.period-day-cal__bar--in {
  background: var(--color-income);
}

.period-day-cal__bar--out {
  background: var(--color-expense);
}

.period-day-cal__caption {
  appearance: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  margin: var(--space-1) 0 0;
  padding: var(--space-3);
  border-radius: 12px;
  background: color-mix(in srgb, var(--color-bg-inset) 50%, var(--color-bg-elevated));
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  font: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  text-align: start;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

@media (hover: hover) and (pointer: fine) {
  .period-day-cal__caption:hover {
    border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  }
}

.period-day-cal__caption-date {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  text-transform: capitalize;
}

.period-day-cal__caption-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.period-day-cal__caption-row .font-mono-amount {
  margin-left: auto;
}

@media (min-width: 640px) {
  .period-day-cal__day,
  .period-day-cal__pad {
    min-height: 3.75rem;
    padding: 6px;
  }
}
</style>
