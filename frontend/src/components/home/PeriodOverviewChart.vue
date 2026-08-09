<template>
  <article class="period-chart">
    <header class="period-chart__header">
      <div class="period-chart__titles">
        <h2 class="period-chart__title">{{ t('home.periodFlow') }}</h2>
        <p class="period-chart__subtitle">{{ t('home.periodFlowHint') }}</p>
      </div>
    </header>

    <p v-if="fxNote" class="period-chart__fx">{{ fxNote }}</p>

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
      <!-- Mobile-first: balance hero + thick bars (ring is secondary on larger screens) -->
      <div class="period-chart__hero">
        <span class="period-chart__hero-label">{{ t('home.balance') }}</span>
        <p
          class="period-chart__hero-value font-mono-amount"
          :class="net >= 0 ? 'period-chart__hero-value--pos' : 'period-chart__hero-value--neg'"
        >
          {{ netDisplay }}
        </p>
        <p class="period-chart__hero-currency">{{ displayCurrency }}</p>
      </div>

      <div class="period-chart__body">
        <div class="period-chart__ring-wrap" aria-hidden="true">
          <svg class="period-chart__ring" viewBox="0 0 120 120">
            <circle
              class="period-chart__track"
              cx="60"
              cy="60"
              :r="radius"
              fill="none"
              :stroke-width="stroke"
            />
            <circle
              v-for="seg in ringSegments"
              :key="seg.key"
              class="period-chart__arc"
              :class="`period-chart__arc--${seg.key}`"
              cx="60"
              cy="60"
              :r="radius"
              fill="none"
              :stroke-width="stroke"
              :stroke-dasharray="seg.dash"
              :stroke-dashoffset="seg.offset"
              stroke-linecap="round"
            />
          </svg>
        </div>

        <div class="period-chart__bars">
          <div
            v-for="item in legend"
            :key="item.key"
            class="period-chart__bar-row"
          >
            <div class="period-chart__bar-meta">
              <span class="period-chart__bar-label">
                <span class="period-chart__dot" :class="`period-chart__dot--${item.key}`" />
                {{ item.label }}
              </span>
              <span
                class="period-chart__bar-amount font-mono-amount"
                :class="`period-chart__bar-amount--${item.key}`"
              >
                {{ formatAmountCompact(item.value, displayCurrency) }}
              </span>
            </div>
            <div class="period-chart__track-bar" role="presentation">
              <div
                class="period-chart__fill"
                :class="`period-chart__fill--${item.key}`"
                :style="{ width: `${barPct(item.value)}%` }"
              />
            </div>
            <span class="period-chart__bar-pct">{{ item.pct }}%</span>
          </div>
        </div>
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
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { calendarOutline } from 'ionicons/icons'
import EmptyState from '@/components/ui/EmptyState.vue'
import PeriodFlowDetail from '@/components/home/PeriodFlowDetail.vue'
import { formatAmountCompact } from '@/utils/format'
import { useFxRate } from '@/composables/useFxRate'
import {
  CURRENCY_FILTER_TOTAL,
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
const { rate } = useFxRate()

const radius = 46
const stroke = 12
const circumference = 2 * Math.PI * radius

const detailOpen = ref(false)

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

const incomeTotal = computed(() => {
  if (useItemFlow.value) return itemFlow.value.income
  if (activeTab.value === CURRENCY_FILTER_TOTAL) {
    return Number(props.balanceCombinedCrc?.breakdown?.income) || 0
  }
  return partFor(activeTab.value, 'income')
})

const expenseTotal = computed(() => {
  if (useItemFlow.value) return itemFlow.value.expense
  const exp =
    activeTab.value === CURRENCY_FILTER_TOTAL
      ? Number(props.balanceCombinedCrc?.breakdown?.expense) || 0
      : partFor(activeTab.value, 'expense')
  const loan =
    activeTab.value === CURRENCY_FILTER_TOTAL
      ? Number(props.balanceCombinedCrc?.breakdown?.loan) || 0
      : partFor(activeTab.value, 'loan')
  return Math.round((exp + loan) * 100) / 100
})

const net = computed(() => {
  if (useItemFlow.value) return itemFlow.value.net
  if (activeTab.value === CURRENCY_FILTER_TOTAL) {
    return Number(props.balanceCombinedCrc?.total) || incomeTotal.value - expenseTotal.value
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

const fxNote = computed(() => {
  if (!isCombinedCurrencyTab(activeTab.value)) return ''
  const meta = props.balanceCombinedCrc?.rate || rate.value
  if (!meta?.venta) return ''
  return t('home.fxRateNote', {
    venta: formatAmountCompact(meta.venta, 'CRC'),
    date: meta.fecha || '',
  })
})

const scaleMax = computed(() =>
  Math.max(incomeTotal.value, expenseTotal.value, 1),
)

function barPct(value) {
  return Math.min(100, Math.round((Math.max(0, value) / scaleMax.value) * 1000) / 10)
}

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

const ringSegments = computed(() => {
  let cursor = 0
  return legend.value.map((p) => {
    const len = volume.value > 0 ? (p.value / volume.value) * circumference : 0
    const seg = {
      key: p.key,
      dash: `${len} ${circumference - len}`,
      offset: -cursor,
    }
    cursor += len
    return seg
  })
})
</script>

<style scoped>
.period-chart {
  box-sizing: border-box;
  background:
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 72%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 48%
    );
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 24px;
  box-shadow:
    0 16px 36px color-mix(in srgb, var(--color-primary) 10%, transparent),
    var(--shadow-md);
  padding: 16px 14px 14px;
  animation: period-chart-rise var(--duration-normal) var(--ease-out);
}

.period-chart__header {
  margin-bottom: 12px;
}

.period-chart__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.period-chart__subtitle {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.period-chart__fx {
  margin: 0 0 12px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.period-chart__empty {
  padding: 12px 0 4px;
}

.period-chart__hero {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-bottom: 16px;
  padding: 14px 14px 12px;
  border-radius: 18px;
  background: color-mix(in srgb, var(--color-bg-elevated) 88%, transparent);
  border: 1px solid var(--color-border-subtle);
  box-shadow: var(--shadow-sm);
}

.period-chart__hero-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.period-chart__hero-value {
  margin: 0;
  font-size: clamp(1.55rem, 7vw, 2rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.1;
  color: var(--color-text);
}

.period-chart__hero-value--pos { color: var(--color-income); }
.period-chart__hero-value--neg { color: var(--color-expense); }

.period-chart__hero-currency {
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.period-chart__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Ring is secondary on phone — keep layout bars-first */
.period-chart__ring-wrap {
  display: none;
}

.period-chart__ring {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.period-chart__track {
  stroke: var(--color-bg-inset);
}

.period-chart__arc {
  transition: stroke-dasharray var(--duration-normal) var(--ease-out);
}

.period-chart__arc--income { stroke: var(--color-income); }
.period-chart__arc--expense { stroke: var(--color-expense); }
.period-chart__arc--loan { stroke: var(--color-loan); }

.period-chart__bars {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.period-chart__bar-row {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'meta meta'
    'bar pct';
  gap: 6px 10px;
  align-items: center;
}

.period-chart__bar-meta {
  grid-area: meta;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.period-chart__bar-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
}

.period-chart__bar-amount {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.period-chart__bar-amount--income { color: var(--color-income); }
.period-chart__bar-amount--expense { color: var(--color-expense); }
.period-chart__bar-amount--loan { color: var(--color-loan); }

.period-chart__track-bar {
  grid-area: bar;
  height: 12px;
  border-radius: var(--radius-full);
  background: var(--color-bg-inset);
  overflow: hidden;
}

.period-chart__bar-pct {
  grid-area: pct;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  min-width: 2.25rem;
  text-align: right;
}

.period-chart__fill {
  height: 100%;
  min-width: 0;
  border-radius: var(--radius-full);
  transition: width var(--duration-normal) var(--ease-out);
}

.period-chart__fill--income {
  background: linear-gradient(
    90deg,
    var(--color-income),
    color-mix(in srgb, var(--color-accent) 70%, var(--color-income))
  );
}

.period-chart__fill--expense {
  background: linear-gradient(
    90deg,
    var(--color-expense),
    color-mix(in srgb, var(--color-expense) 75%, var(--color-bg-elevated))
  );
}

.period-chart__fill--loan {
  background: linear-gradient(
    90deg,
    var(--color-loan),
    color-mix(in srgb, var(--color-loan) 75%, var(--color-bg-elevated))
  );
}

.period-chart__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.period-chart__dot--income { background: var(--color-income); }
.period-chart__dot--expense { background: var(--color-expense); }
.period-chart__dot--loan { background: var(--color-loan); }

.period-chart__detail-btn {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 16px;
  min-height: var(--layout-touch-target);
  padding: 0 16px;
  border: none;
  border-radius: var(--radius-full);
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--color-primary) 82%, var(--color-accent)),
      var(--color-primary)
    );
  color: var(--color-text-inverse);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  box-shadow: 0 8px 18px color-mix(in srgb, var(--color-primary) 24%, transparent);
}

.period-chart__detail-btn:active {
  transform: scale(0.985);
}

@media (min-width: 640px) {
  .period-chart {
    padding: 20px;
  }

  .period-chart__ring-wrap {
    display: block;
    position: relative;
    width: 9.5rem;
    flex-shrink: 0;
    aspect-ratio: 1;
  }

  .period-chart__body {
    flex-direction: row;
    align-items: center;
    gap: 24px;
  }

  .period-chart__bars {
    flex: 1 1 auto;
  }

  .period-chart__hero-value {
    font-size: var(--font-size-3xl);
  }
}

@keyframes period-chart-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .period-chart,
  .period-chart__arc,
  .period-chart__fill {
    animation: none;
    transition: none;
  }
}
</style>
