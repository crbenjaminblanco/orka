<template>
  <article class="tab-chart">
    <header class="tab-chart__header">
      <div class="tab-chart__heading">
        <h2 class="tab-chart__title">{{ title }}</h2>
        <p v-if="hasData" class="tab-chart__hero">
          <span class="tab-chart__hero-label">{{ centerLabel }}</span>
          <span class="tab-chart__hero-value font-mono-amount">
            {{ formatAmountCompact(total, currency) }}
          </span>
        </p>
      </div>
      <div v-if="$slots.modes" class="tab-chart__modes">
        <slot name="modes" />
      </div>
    </header>

    <EmptyState
      v-if="!hasData"
      class="tab-chart__empty"
      :message="emptyMessage"
      :icon="calendarOutline"
    />

    <div
      v-else
      class="tab-chart__plot"
      :class="{ 'tab-chart__plot--bars': !isWide }"
      :style="plotStyle"
      role="img"
      :aria-label="stackAria"
    >
      <Bar
        v-if="!isWide"
        :data="barData"
        :options="barOptions"
      />
      <Doughnut
        v-else
        :data="doughnutData"
        :options="doughnutOptions"
      />
    </div>
  </article>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { calendarOutline } from 'ionicons/icons'
import '@/lib/chartjs'
import { Bar, Doughnut } from 'vue-chartjs'
import EmptyState from '@/components/ui/EmptyState.vue'
import { formatAmountAbbreviated, formatAmountCompact } from '@/utils/format'
import { SM_MQ } from '@/constants/breakpoints'
import { useChartPalette, toneColor, withAlpha } from '@/composables/useChartPalette'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  centerLabel: { type: String, default: '' },
  emptyMessage: { type: String, required: true },
  segments: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  currency: { type: String, default: 'CRC' },
})

const palette = useChartPalette()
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

const hasData = computed(() => props.total > 0 && props.segments.length > 0)

const stackAria = computed(() =>
  props.segments.map((s) => `${s.label} ${s.pct}%`).join(', '),
)

const chartSegments = computed(() => props.segments.slice(0, 8))

const segmentColors = computed(() =>
  chartSegments.value.map((s) => toneColor(s.tone || 'neutral', palette.value)),
)

const plotStyle = computed(() => {
  if (isWide.value) return undefined
  const rows = Math.max(2, chartSegments.value.length)
  return { height: `max(10rem, calc(${rows} * 2.15rem + 1.75rem))` }
})

const barData = computed(() => ({
  labels: chartSegments.value.map((s) => s.label),
  datasets: [
    {
      data: chartSegments.value.map((s) => s.value),
      backgroundColor: segmentColors.value,
      borderWidth: 0,
      borderRadius: 6,
      barPercentage: 0.72,
    },
  ],
}))

const doughnutData = computed(() => ({
  labels: chartSegments.value.map((s) => s.label),
  datasets: [
    {
      data: chartSegments.value.map((s) => s.value),
      backgroundColor: segmentColors.value,
      borderColor: palette.value.elevated,
      borderWidth: 2,
      hoverOffset: 4,
    },
  ],
}))

function tooltipValue(ctx) {
  if (typeof ctx.parsed === 'number') return ctx.parsed
  if (ctx.chart?.options?.indexAxis === 'y') return ctx.parsed.x
  return ctx.parsed.y ?? ctx.raw
}

const sharedPlugins = computed(() => {
  const colors = palette.value
  const currency = props.currency
  return {
    legend: {
      display: isWide.value,
      position: 'right',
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
      callbacks: {
        label(ctx) {
          return ` ${formatAmountCompact(tooltipValue(ctx), currency)}`
        },
      },
    },
  }
})

const barOptions = computed(() => {
  const colors = palette.value
  const currency = props.currency
  return {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: colors.reducedMotion ? false : { duration: 280 },
    plugins: {
      ...sharedPlugins.value,
      legend: { display: false },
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

const doughnutOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: palette.value.reducedMotion ? false : { duration: 280 },
  cutout: '62%',
  plugins: sharedPlugins.value,
}))
</script>

<style scoped>
.tab-chart {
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
  margin-bottom: var(--layout-stack);
}

.tab-chart__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.tab-chart__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.tab-chart__title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.tab-chart__modes {
  min-width: 0;
  width: 100%;
}

.tab-chart__empty {
  padding: var(--space-2) 0;
}

.tab-chart__hero {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
}

.tab-chart__hero-label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.tab-chart__hero-value {
  font-size: clamp(1.65rem, 8vw, 2rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: 1.05;
}

.tab-chart__plot {
  position: relative;
  width: 100%;
  min-width: 0;
  height: 14.5rem;
}

@media (min-width: 640px) {
  .tab-chart {
    padding: var(--layout-card-padding);
  }

  .tab-chart__title {
    font-size: var(--font-size-lg);
  }

  .tab-chart__hero-value {
    font-size: var(--font-size-3xl);
  }

  .tab-chart__plot {
    height: 16rem;
  }
}
</style>
