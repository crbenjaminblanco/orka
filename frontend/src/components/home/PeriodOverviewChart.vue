<template>
  <article class="period-chart">
    <header class="period-chart__header">
      <div class="period-chart__titles">
        <h2 class="period-chart__title">{{ t('home.periodFlow') }}</h2>
      </div>
    </header>

    <EmptyState
      v-if="!hasData"
      class="period-chart__empty"
      :message="emptyMessage"
      :icon="calendarOutline"
      :clickable="Boolean(emptyAction)"
      :action-label="emptyActionLabel"
      @action="emptyAction?.()"
    />

    <template v-else>
      <div class="period-chart__hero">
        <span class="period-chart__hero-label">{{ t('home.balance') }}</span>
        <p
          class="period-chart__hero-value font-mono-amount"
          :class="net >= 0 ? 'period-chart__hero-value--pos' : 'period-chart__hero-value--neg'"
        >
          {{ netDisplay }}
        </p>
      </div>

      <div
        class="period-chart__plot"
        :style="plotStyle"
        role="img"
        :aria-label="plotAria"
      >
        <Bar
          v-if="!isWide"
          :data="barData"
          :options="barOptions"
        />
        <OrkaDoughnut
          v-else
          :segments="doughnutSegments"
          :aria-label="plotAria"
          :currency="displayCurrency"
          cutout="62%"
          legend
          legend-position="right"
        />
      </div>

      <button
        type="button"
        class="period-chart__detail-btn"
        @click="detailOpen = true"
      >
        {{ t('home.viewFlowDetail') }}
      </button>
    </template>

    <PeriodFlowDetail
      v-model:is-open="detailOpen"
      :expenses="props.expenses"
      :income="props.income"
      :loans="props.loans"
      :currency-tab="currencyTab"
      :empty-message="emptyMessage"
    />
  </article>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { calendarOutline } from 'ionicons/icons'
import '@/lib/chartjs'
import { Bar } from 'vue-chartjs'
import EmptyState from '@/components/ui/EmptyState.vue'
import PeriodFlowDetail from '@/components/home/PeriodFlowDetail.vue'
import OrkaDoughnut from '@/components/charts/OrkaDoughnut.vue'
import { formatAmountAbbreviated, formatAmountCompact } from '@/utils/format'
import { toUsd } from '@/composables/useFxRate'
import { useChartPalette, withAlpha } from '@/composables/useChartPalette'
import { SM_MQ } from '@/constants/breakpoints'
import {
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  displayCurrencyForFilter,
  isCombinedCurrencyTab,
} from '@/constants/currencyFilter'
import { buildHomeFlow } from '@/utils/homeCharts'

const props = defineProps({
  balanceByCurrency: {
    type: Object,
    default: () => ({}),
  },
  balanceCombinedCrc: {
    type: Object,
    default: null,
  },
  expenses: { type: Array, default: () => [] },
  income: { type: Array, default: () => [] },
  loans: { type: Array, default: () => [] },
  currencyTab: { type: String, default: CURRENCY_FILTER_TOTAL },
  /** When true, never fall back to account balance totals (group filters). */
  scopedToItems: { type: Boolean, default: false },
  emptyMessage: {
    type: String,
    default: '',
  },
  emptyAction: {
    type: Function,
    default: null,
  },
  emptyActionLabel: {
    type: String,
    default: '',
  },
})

const { t } = useI18n()
const palette = useChartPalette()
const detailOpen = ref(false)
const isWide = ref(false)
let mediaQuery = null

function syncWide(event) {
  isWide.value = event.matches
}

onMounted(() => {
  mediaQuery = window.matchMedia(SM_MQ)
  isWide.value = mediaQuery.matches
  mediaQuery.addEventListener('change', syncWide)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncWide)
})

const useItemFlow = computed(() => {
  if (props.scopedToItems) return true
  return (
    (props.expenses?.length || 0) +
      (props.income?.length || 0) +
      (props.loans?.length || 0) >
    0
  )
})

const activeTab = computed(() => props.currencyTab)

const itemFlow = computed(() =>
  buildHomeFlow({
    expenses: props.expenses,
    income: props.income,
    loans: props.loans,
    currencyTab: activeTab.value,
  }),
)

function partFor(code, key) {
  return Number(props.balanceByCurrency?.[code]?.breakdown?.[key]) || 0
}

/** Backend totals are CRC; convert when →USD without item lists. */
function combinedCrcPart(key) {
  return Number(props.balanceCombinedCrc?.breakdown?.[key]) || 0
}

function combinedAsDisplay(crcValue) {
  if (activeTab.value === CURRENCY_FILTER_USD_ALL) {
    return toUsd(crcValue, 'CRC') ?? 0
  }
  return crcValue
}

const incomeTotal = computed(() => {
  if (useItemFlow.value) return itemFlow.value.income
  if (isCombinedCurrencyTab(activeTab.value)) {
    return combinedAsDisplay(combinedCrcPart('income'))
  }
  return partFor(activeTab.value, 'income')
})

const expenseTotal = computed(() => {
  if (useItemFlow.value) return itemFlow.value.expense
  const exp = isCombinedCurrencyTab(activeTab.value)
    ? combinedCrcPart('expense')
    : partFor(activeTab.value, 'expense')
  const loan = isCombinedCurrencyTab(activeTab.value)
    ? combinedCrcPart('loan')
    : partFor(activeTab.value, 'loan')
  return combinedAsDisplay(Math.round((exp + loan) * 100) / 100)
})

const net = computed(() => {
  if (useItemFlow.value) return itemFlow.value.net
  if (isCombinedCurrencyTab(activeTab.value)) {
    const crcNet =
      Number(props.balanceCombinedCrc?.total) ||
      combinedCrcPart('income') - (combinedCrcPart('expense') + combinedCrcPart('loan'))
    return combinedAsDisplay(crcNet)
  }
  return incomeTotal.value - expenseTotal.value
})

const displayCurrency = computed(() =>
  useItemFlow.value
    ? itemFlow.value.displayCurrency
    : displayCurrencyForFilter(activeTab.value),
)

const volume = computed(() => incomeTotal.value + expenseTotal.value)

const hasData = computed(() => volume.value > 0)

const netDisplay = computed(() => {
  const formatted = formatAmountCompact(Math.abs(net.value), displayCurrency.value)
  return net.value < 0 ? `-${formatted}` : formatted
})

function share(value) {
  if (volume.value <= 0) return 0
  return Math.round((value / volume.value) * 100)
}

const legend = computed(() =>
  [
    { key: 'income', label: t('home.income'), value: incomeTotal.value, pct: share(incomeTotal.value) },
    { key: 'expense', label: t('home.expenses'), value: expenseTotal.value, pct: share(expenseTotal.value) },
  ].filter((item) => item.value > 0),
)

const plotAria = computed(() =>
  legend.value.map((item) => `${item.label} ${item.pct}%`).join(', '),
)

const segmentColors = computed(() => {
  const colors = palette.value
  return {
    income: colors.income,
    expense: colors.expense,
  }
})

const doughnutSegments = computed(() =>
  legend.value.map((item) => ({
    label: item.label,
    value: item.value,
    color: segmentColors.value[item.key],
  })),
)

const plotStyle = computed(() => {
  if (isWide.value) return undefined
  const rows = Math.max(2, legend.value.length)
  return { height: `max(8rem, calc(${rows} * 2.15rem + 1.75rem))` }
})

const barData = computed(() => ({
  labels: legend.value.map((item) => item.label),
  datasets: [
    {
      data: legend.value.map((item) => item.value),
      backgroundColor: legend.value.map((item) => segmentColors.value[item.key]),
      borderWidth: 0,
      borderRadius: 6,
      barPercentage: 0.72,
    },
  ],
}))

const barOptions = computed(() => {
  const colors = palette.value
  const currency = displayCurrency.value
  return {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: colors.reducedMotion ? false : { duration: 280 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: colors.elevated,
        titleColor: colors.text,
        bodyColor: colors.textSecondary,
        borderColor: colors.border,
        borderWidth: 1,
        padding: 10,
        callbacks: {
          label(ctx) {
            const value = ctx.parsed.x ?? ctx.raw
            return ` ${formatAmountCompact(value, currency)}`
          },
        },
      },
    },
    layout: { padding: { right: 8 } },
    scales: {
      x: {
        grid: { color: withAlpha(colors.border, 0.9) },
        ticks: {
          color: colors.textMuted,
          font: { family: colors.fontFamily, size: 11 },
          callback(value) {
            return formatAmountAbbreviated(value, currency)
          },
          maxTicksLimit: 4,
        },
        border: { display: false },
      },
      y: {
        grid: { display: false },
        ticks: {
          color: colors.textSecondary,
          font: { family: colors.fontFamily, size: 11, weight: '600' },
          autoSkip: false,
        },
        border: { display: false },
      },
    },
  }
})
</script>

<style scoped>
.period-chart {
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
  animation: period-chart-rise var(--duration-normal) var(--ease-out);
}

.period-chart__header {
  margin-bottom: var(--space-2);
}

.period-chart__title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.period-chart__empty {
  padding: var(--space-2) 0;
}

.period-chart__hero {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-bottom: var(--space-3);
}

.period-chart__hero-label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.period-chart__hero-value {
  margin: 0;
  font-size: clamp(1.55rem, 7.5vw, 2rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.1;
  color: var(--color-text);
}

.period-chart__hero-value--pos { color: var(--color-income); }
.period-chart__hero-value--neg { color: var(--color-expense); }

.period-chart__plot {
  position: relative;
  width: 100%;
  min-width: 0;
  height: 14.5rem;
}

.period-chart__detail-btn {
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
  -webkit-tap-highlight-color: transparent;
  transition:
    transform var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.period-chart__detail-btn:active {
  transform: scale(0.985);
  background: color-mix(in srgb, var(--color-primary-muted) 75%, var(--color-bg-elevated));
}

@media (min-width: 640px) {
  .period-chart {
    padding: var(--layout-card-padding);
  }

  .period-chart__title {
    font-size: var(--font-size-lg);
  }

  .period-chart__hero {
    margin-bottom: var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-radius: calc(var(--layout-card-radius) - 6px);
    background: color-mix(in srgb, var(--color-bg-inset) 55%, var(--color-bg-elevated));
    border: 1px solid color-mix(in srgb, var(--color-primary) 10%, var(--color-border-subtle));
  }

  .period-chart__hero-value {
    font-size: var(--font-size-3xl);
  }

  .period-chart__plot {
    height: 16rem;
  }
}

@media (min-width: 1024px) {
  .period-chart__detail-btn {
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

@keyframes period-chart-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .period-chart {
    animation: none;
    transition: none;
  }

  .period-chart__detail-btn:active {
    transform: none;
  }
}
</style>
