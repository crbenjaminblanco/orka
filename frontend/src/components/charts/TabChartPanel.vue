<template>
  <TabBreakdownChart
    :title="title"
    :subtitle="subtitle"
    :center-label="centerLabel"
    :empty-message="emptyMessage"
    :currency="resolvedCurrency"
    :segments="active.segments"
    :total="active.total"
  >
    <template v-if="modes.length > 1" #modes>
      <div
        class="chart-modes"
        role="tablist"
        :aria-label="t('charts.groupBy')"
      >
        <button
          v-for="mode in modes"
          :key="mode.id"
          type="button"
          role="tab"
          class="chart-modes__tab"
          :class="{ 'chart-modes__tab--active': mode.id === groupBy }"
          :aria-selected="mode.id === groupBy"
          @click="groupBy = mode.id"
        >
          {{ mode.label }}
        </button>
      </div>
    </template>
  </TabBreakdownChart>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import TabBreakdownChart from '@/components/charts/TabBreakdownChart.vue'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import {
  buildExpenseAccountSegments,
  buildExpenseCategorySegments,
  buildIncomeAccountSegments,
  buildLoanAccountSegments,
  buildTabChartSegments,
  displayCurrencyForTab,
} from '@/utils/tabCharts'

const props = defineProps({
  type: {
    type: String,
    required: true,
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
  items: { type: Array, default: () => [] },
  currencyTab: { type: String, default: CURRENCY_FILTER_TOTAL },
  displayCurrency: { type: String, default: 'CRC' },
  emptyMessage: { type: String, required: true },
})

const { t, te } = useI18n()

/**
 * Shared chart filter convention across tabs:
 * expense: category → account → priority
 * income / loan: domain mode → account
 */
const MODES = {
  expense: [
    { id: 'category', labelKey: 'charts.modes.category' },
    { id: 'account', labelKey: 'charts.modes.account' },
    { id: 'priority', labelKey: 'charts.modes.priority' },
  ],
  income: [
    { id: 'source', labelKey: 'charts.modes.source' },
    { id: 'account', labelKey: 'charts.modes.account' },
  ],
  loan: [
    { id: 'type', labelKey: 'charts.modes.type' },
    { id: 'account', labelKey: 'charts.modes.account' },
  ],
}

const groupBy = ref(MODES[props.type]?.[0]?.id || 'priority')

watch(
  () => props.type,
  (type) => {
    groupBy.value = MODES[type]?.[0]?.id || 'priority'
  },
)

const modes = computed(() =>
  (MODES[props.type] || []).map((m) => ({ id: m.id, label: t(m.labelKey) })),
)

const chartOpts = computed(() => ({
  t,
  te,
  currencyTab: props.currencyTab,
}))

const title = computed(() => t(`charts.${props.type}.title`))
const subtitle = computed(() => t(`charts.${props.type}.modes.${groupBy.value}`))
const centerLabel = computed(() => t(`charts.${props.type}.center`))

const resolvedCurrency = computed(
  () => props.displayCurrency || displayCurrencyForTab(props.currencyTab),
)

const active = computed(() => {
  const opts = chartOpts.value
  const mode = groupBy.value

  if (mode === 'account') {
    if (props.type === 'expense') return buildExpenseAccountSegments(props.items, opts)
    if (props.type === 'income') return buildIncomeAccountSegments(props.items, opts)
    if (props.type === 'loan') return buildLoanAccountSegments(props.items, opts)
  }

  if (props.type === 'expense') {
    return mode === 'category'
      ? buildExpenseCategorySegments(props.items, opts)
      : buildTabChartSegments(props.items, 'expense', opts)
  }
  if (props.type === 'income') {
    return buildTabChartSegments(props.items, 'income', opts)
  }
  if (props.type === 'loan') {
    return buildTabChartSegments(props.items, 'loan', opts)
  }
  return buildTabChartSegments(props.items, props.type, opts)
})
</script>

<style scoped>
.chart-modes {
  display: flex;
  flex-wrap: nowrap;
  gap: 6px;
  max-width: 100%;
  overflow-x: auto;
  padding: 2px 0;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.chart-modes::-webkit-scrollbar {
  display: none;
}

.chart-modes__tab {
  appearance: none;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  background: color-mix(in srgb, var(--color-bg-elevated) 92%, transparent);
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  min-height: 32px;
  padding: 5px 12px;
  border-radius: var(--radius-full);
  cursor: pointer;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.chart-modes__tab:active {
  transform: scale(0.97);
}

.chart-modes__tab--active {
  background: color-mix(in srgb, var(--color-primary-muted) 88%, var(--color-bg-elevated));
  border-color: color-mix(in srgb, var(--color-primary) 28%, var(--color-border));
  color: var(--color-primary);
}
</style>
