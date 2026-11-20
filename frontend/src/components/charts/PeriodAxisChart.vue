<template>
  <article class="period-axis">
    <header class="period-axis__header">
      <div class="period-axis__titles">
        <h2 class="period-axis__title">{{ t('charts.periodAxis.title') }}</h2>
        <p class="period-axis__subtitle">{{ subtitle }}</p>
      </div>
      <label class="period-axis__check">
        <input
          v-model="byPayDate"
          type="checkbox"
          class="period-axis__checkbox"
        />
        <span>{{ t('charts.periodAxis.byPayDate') }}</span>
      </label>
    </header>

    <EmptyState
      v-if="!hasData"
      class="period-axis__empty"
      :message="emptyMessage"
      :icon="calendarOutline"
      :clickable="Boolean(emptyAction)"
      :action-label="emptyActionLabel"
      @action="emptyAction?.()"
    />

    <template v-else>
      <div class="period-axis__hero">
        <span class="period-axis__hero-label">{{ t('home.budget.netLabel') }}</span>
        <p
          class="period-axis__hero-value font-mono-amount"
          :class="series.net >= 0 ? 'period-axis__hero-value--pos' : 'period-axis__hero-value--neg'"
        >
          {{ netDisplay }}
        </p>
      </div>

      <PeriodDayCalendar
        v-if="series.mode === 'calendar'"
        :points="series.points"
        :currency="series.currency"
        @select="openBucketDetail"
      />

      <div
        v-else
        class="period-axis__plot"
        role="img"
        :aria-label="ariaLabel"
      >
        <Bar
          :data="chartData"
          :options="chartOptions"
        />
      </div>

      <button
        type="button"
        class="period-axis__detail-btn"
        @click="openPeriodDetail"
      >
        {{ t('home.viewFlowDetail') }}
      </button>
    </template>

    <PeriodFlowDetail
      v-model:is-open="detailOpen"
      :expenses="detailExpenses"
      :income="detailIncome"
      :loans="detailLoans"
      :currency-tab="currencyTab"
      :title="detailTitle"
      :subtitle="detailSubtitle"
      :empty-message="detailEmpty"
    />
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { calendarOutline } from 'ionicons/icons'
import '@/lib/chartjs'
import { Bar } from 'vue-chartjs'
import EmptyState from '@/components/ui/EmptyState.vue'
import PeriodFlowDetail from '@/components/home/PeriodFlowDetail.vue'
import PeriodDayCalendar from '@/components/charts/PeriodDayCalendar.vue'
import { formatAmountAbbreviated, formatAmountCompact } from '@/utils/format'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import { buildPeriodAxisSeries } from '@/utils/periodAxis'
import { filterItemsByAxisKey } from '@/utils/dateFilter'
import { useChartPalette, withAlpha } from '@/composables/useChartPalette'

const props = defineProps({
  expenses: { type: Array, default: () => [] },
  income: { type: Array, default: () => [] },
  loans: { type: Array, default: () => [] },
  currencyTab: { type: String, default: CURRENCY_FILTER_TOTAL },
  filter: { type: Object, required: true },
  emptyMessage: { type: String, required: true },
  emptyAction: { type: Function, default: null },
  emptyActionLabel: { type: String, default: '' },
})

const { t, locale } = useI18n()
const detailOpen = ref(false)
const bucketKey = ref(null)
const bucketDate = ref(null)
const byPayDate = ref(true)
const palette = useChartPalette()

const series = computed(() =>
  buildPeriodAxisSeries({
    expenses: props.expenses,
    income: props.income,
    loans: props.loans,
    filter: props.filter,
    currencyTab: props.currencyTab,
    locale: locale.value,
    byPayDate: byPayDate.value,
  }),
)

const hasData = computed(
  () => series.value.points.length > 0 && (series.value.income > 0 || series.value.expense > 0),
)

const isMonthBucket = computed(() => {
  const gran = series.value.granularity
  return gran === 'year' || gran === 'quarter'
})

const detailExpenses = computed(() =>
  filterItemsByAxisKey(props.expenses, bucketKey.value, series.value.granularity, {
    byPayDate: byPayDate.value,
  }),
)
const detailIncome = computed(() =>
  filterItemsByAxisKey(props.income, bucketKey.value, series.value.granularity, {
    byPayDate: byPayDate.value,
  }),
)
const detailLoans = computed(() =>
  filterItemsByAxisKey(props.loans, bucketKey.value, series.value.granularity, {
    byPayDate: byPayDate.value,
  }),
)

function formatBucketLabel(date) {
  if (!date) return ''
  const opts = isMonthBucket.value
    ? { month: 'long', year: 'numeric' }
    : { weekday: 'long', day: 'numeric', month: 'long' }
  const raw = new Intl.DateTimeFormat(locale.value, opts).format(date)
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

const detailTitle = computed(() =>
  bucketDate.value ? formatBucketLabel(bucketDate.value) : '',
)

const detailSubtitle = computed(() => {
  if (!bucketKey.value) return ''
  if (byPayDate.value) {
    return t(
      isMonthBucket.value
        ? 'charts.periodAxis.bucketHintPayMonth'
        : 'charts.periodAxis.bucketHintPay',
    )
  }
  return t(
    isMonthBucket.value ? 'charts.periodAxis.bucketHintMonth' : 'charts.periodAxis.bucketHint',
  )
})

const detailEmpty = computed(() => {
  if (!bucketKey.value) return props.emptyMessage
  return t(
    isMonthBucket.value
      ? 'charts.periodAxis.bucketEmptyMonth'
      : 'charts.periodAxis.bucketEmpty',
  )
})

function openPeriodDetail() {
  bucketKey.value = null
  bucketDate.value = null
  detailOpen.value = true
}

function openBucketDetail(point) {
  if (!point?.key) return
  bucketKey.value = point.key
  bucketDate.value = point.date || null
  detailOpen.value = true
}

const subtitle = computed(() => {
  const gran = series.value.granularity
  if (byPayDate.value) {
    const payKey = {
      day: 'charts.periodAxis.subtitleDayPay',
      week: 'charts.periodAxis.subtitleWeekPay',
      month: 'charts.periodAxis.subtitleCalendarPay',
      quarter: 'charts.periodAxis.subtitleQuarterPay',
      year: 'charts.periodAxis.subtitleYearPay',
    }[gran]
    if (payKey) return t(payKey)
  }
  const key = {
    day: 'charts.periodAxis.subtitleDay',
    week: 'charts.periodAxis.subtitleWeek',
    month: 'charts.periodAxis.subtitleCalendar',
    quarter: 'charts.periodAxis.subtitleQuarter',
    year: 'charts.periodAxis.subtitleYear',
  }[gran]
  return t(key || 'charts.periodAxis.subtitleMonth')
})

const netDisplay = computed(() => {
  const formatted = formatAmountCompact(Math.abs(series.value.net), series.value.currency)
  return series.value.net < 0 ? `-${formatted}` : formatted
})

const ariaLabel = computed(() =>
  t('charts.periodAxis.aria', {
    income: formatAmountCompact(series.value.income, series.value.currency),
    expense: formatAmountCompact(series.value.expense, series.value.currency),
    net: netDisplay.value,
  }),
)

const chartData = computed(() => {
  const points = series.value.points
  const colors = palette.value
  const diverge = series.value.mode === 'diverge'
  const inLabel = t('charts.periodAxis.seriesIn')
  const outLabel = t('charts.periodAxis.seriesOut')

  return {
    labels: points.map((point) => point.label),
    datasets: [
      {
        label: inLabel,
        data: points.map((point) => point.income),
        backgroundColor: colors.income,
        borderWidth: 0,
        order: 2,
      },
      {
        label: outLabel,
        data: points.map((point) => (diverge ? -point.expense : point.expense)),
        backgroundColor: colors.expense,
        borderWidth: 0,
        order: 1,
      },
    ],
  }
})

const chartOptions = computed(() => {
  const colors = palette.value
  const currency = series.value.currency
  const count = series.value.points.length
  const gran = series.value.granularity
  const diverge = series.value.mode === 'diverge'
  const axisTimeKey = {
    day: 'charts.periodAxis.axisTimeDay',
    week: 'charts.periodAxis.axisTimeWeek',
    month: 'charts.periodAxis.axisTimeMonth',
    quarter: 'charts.periodAxis.axisTimeQuarter',
    year: 'charts.periodAxis.axisTimeYear',
  }[gran]

  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: colors.reducedMotion ? false : { duration: 280 },
    interaction: {
      mode: 'index',
      intersect: false,
    },
    onHover(event, elements) {
      const target = event?.native?.target
      if (target) target.style.cursor = elements.length ? 'pointer' : 'default'
    },
    onClick(_event, elements) {
      const index = elements?.[0]?.index
      if (index == null) return
      const point = series.value.points[index]
      if (point) openBucketDetail(point)
    },
    plugins: {
      legend: {
        position: 'top',
        align: 'start',
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 12,
          color: colors.textSecondary,
          font: { family: colors.fontFamily, size: 12, weight: '600' },
        },
      },
      tooltip: {
        backgroundColor: colors.elevated,
        titleColor: colors.text,
        bodyColor: colors.textSecondary,
        borderColor: colors.border,
        borderWidth: 1,
        padding: 10,
        displayColors: true,
        callbacks: {
          title(items) {
            const index = items[0]?.dataIndex
            const point = series.value.points[index]
            if (!point?.date) return items[0]?.label || ''
            const opts =
              gran === 'year' || gran === 'quarter'
                ? { month: 'long', year: 'numeric' }
                : { weekday: 'long', day: 'numeric', month: 'long' }
            return new Intl.DateTimeFormat(locale.value, opts).format(point.date)
          },
          label(ctx) {
            const value = Math.abs(ctx.parsed.y ?? 0)
            return ` ${ctx.dataset.label}: ${formatAmountCompact(value, currency)}`
          },
        },
      },
    },
    layout: {
      padding: { top: 2, right: 4 },
    },
    scales: {
      x: {
        stacked: false,
        grid: { display: false },
        title: {
          display: gran !== 'week',
          text: t(axisTimeKey || 'charts.periodAxis.axisTimeMonth'),
          color: colors.textMuted,
          font: { family: colors.fontFamily, size: 11, weight: '600' },
          padding: { top: 6 },
        },
        ticks: {
          color: colors.textMuted,
          font: { family: colors.fontFamily, size: 11 },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: count > 14 ? 8 : count,
        },
        border: { color: colors.border },
      },
      y: {
        beginAtZero: !diverge,
        grace: '8%',
        grid: {
          color: withAlpha(colors.border, 0.9),
        },
        ticks: {
          color: colors.textMuted,
          font: { family: colors.fontFamily, size: 11 },
          callback(value) {
            return formatAmountAbbreviated(Math.abs(value), currency)
          },
        },
        border: { display: false },
      },
    },
    datasets: {
      bar: {
        borderRadius: 4,
        barPercentage: diverge ? 0.7 : 0.78,
        categoryPercentage: 0.72,
      },
    },
  }
})
</script>

<style scoped>
.period-axis {
  box-sizing: border-box;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse 90% 55% at 100% -10%,
      color-mix(in srgb, var(--color-primary) 8%, transparent),
      transparent 55%
    ),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 45%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 52%
    );
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border-subtle));
  border-radius: var(--layout-card-radius);
  box-shadow:
    0 10px 24px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  padding: var(--space-3);
}

.period-axis__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
  margin-bottom: var(--space-2);
}

.period-axis__titles {
  min-width: 0;
  flex: 1 1 12rem;
}

.period-axis__title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.period-axis__subtitle {
  margin: 2px 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.period-axis__check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 1 1 100%;
  min-height: var(--layout-touch-target);
  margin: 0;
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-bg-inset) 70%, var(--color-bg-elevated));
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.period-axis__checkbox {
  width: 1.1rem;
  height: 1.1rem;
  flex-shrink: 0;
  accent-color: var(--color-primary);
  cursor: pointer;
}

.period-axis__empty {
  padding: var(--space-2) 0;
}

.period-axis__hero {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-bottom: var(--space-3);
}

.period-axis__hero-label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.period-axis__hero-value {
  margin: 0;
  font-size: clamp(1.55rem, 7.5vw, 2rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.1;
}

.period-axis__hero-value--pos { color: var(--color-income); }
.period-axis__hero-value--neg { color: var(--color-expense); }

.period-axis__plot {
  position: relative;
  width: 100%;
  min-width: 0;
  height: 14.5rem;
}

.period-axis__detail-btn {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: var(--space-4);
  min-height: var(--layout-touch-target);
  padding: 0 var(--space-4);
  border: 1px solid color-mix(in srgb, var(--color-primary) 22%, var(--color-border));
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-primary-muted) 55%, var(--color-bg-elevated));
  color: var(--color-primary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.period-axis__detail-btn:active {
  transform: scale(0.985);
}

@media (min-width: 640px) {
  .period-axis {
    padding: var(--layout-card-padding);
  }

  .period-axis__title {
    font-size: var(--font-size-lg);
  }

  .period-axis__hero {
    margin-bottom: var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-radius: calc(var(--layout-card-radius) - 6px);
    background: color-mix(in srgb, var(--color-bg-inset) 55%, var(--color-bg-elevated));
    border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  }

  .period-axis__hero-value {
    font-size: var(--font-size-3xl);
  }

  .period-axis__plot {
    height: 16.5rem;
  }
}

@media (min-width: 1024px) {
  .period-axis__detail-btn {
    border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent);
    background: linear-gradient(
      135deg,
      var(--color-primary),
      color-mix(in srgb, var(--color-accent) 55%, var(--color-primary))
    );
    color: var(--color-text-inverse);
    box-shadow:
      0 8px 18px color-mix(in srgb, var(--color-primary) 22%, transparent),
      inset 0 1px 0 color-mix(in srgb, #ffffff 22%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .period-axis__detail-btn:active {
    transform: none;
  }
}
</style>
