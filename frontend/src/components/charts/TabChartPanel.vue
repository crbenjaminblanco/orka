<template>
  <TabBreakdownChart
    :key="groupBy"
    :title="title"
    :center-label="centerLabel"
    :empty-message="emptyMessage"
    :currency="resolvedCurrency"
    :segments="active.segments"
    :total="active.total"
  >
    <template v-if="modes.length > 1" #modes>
      <ChartModeFilter
        v-model="groupBy"
        :modes="modes"
        :aria-label="t('charts.groupBy')"
      />
    </template>
  </TabBreakdownChart>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ChartModeFilter from '@/components/charts/ChartModeFilter.vue'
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
  /** Optional override for the chart heading. */
  title: { type: String, default: '' },
  /** Optional override for the center / hero label. */
  centerLabel: { type: String, default: '' },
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

const title = computed(() => props.title || t(`charts.${props.type}.title`))
const centerLabel = computed(() => props.centerLabel || t(`charts.${props.type}.center`))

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
