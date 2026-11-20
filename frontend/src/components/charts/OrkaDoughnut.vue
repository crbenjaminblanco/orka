<template>
  <div
    class="orka-doughnut"
    :class="{ 'orka-doughnut--static': !interactive }"
    role="img"
    :aria-label="ariaLabel"
  >
    <Doughnut :data="chartData" :options="chartOptions" />
    <div v-if="centerText || $slots.center" class="orka-doughnut__center" aria-hidden="true">
      <slot name="center">
        <span class="orka-doughnut__value font-mono-amount">{{ centerText }}</span>
      </slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import '@/lib/chartjs'
import { Doughnut } from 'vue-chartjs'
import { formatAmountCompact } from '@/utils/format'
import { useChartPalette } from '@/composables/useChartPalette'

const props = defineProps({
  segments: { type: Array, default: () => [] },
  centerText: { type: String, default: '' },
  ariaLabel: { type: String, default: '' },
  cutout: { type: String, default: '72%' },
  legend: { type: Boolean, default: false },
  legendPosition: { type: String, default: 'bottom' },
  interactive: { type: Boolean, default: true },
  currency: { type: String, default: '' },
})

const palette = useChartPalette()

const chartData = computed(() => ({
  labels: props.segments.map((s) => s.label),
  datasets: [
    {
      data: props.segments.map((s) => Math.max(0, Number(s.value) || 0)),
      backgroundColor: props.segments.map((s) => s.color),
      borderWidth: 0,
      hoverOffset: props.interactive ? 3 : 0,
    },
  ],
}))

const chartOptions = computed(() => {
  const colors = palette.value
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: colors.reducedMotion ? false : { duration: 280 },
    cutout: props.cutout,
    events: props.interactive ? undefined : [],
    plugins: {
      legend: {
        display: props.legend,
        position: props.legendPosition,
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
        enabled: props.interactive,
        backgroundColor: colors.elevated,
        titleColor: colors.text,
        bodyColor: colors.textSecondary,
        borderColor: colors.border,
        borderWidth: 1,
        padding: 10,
        callbacks: {
          label(ctx) {
            const value = typeof ctx.parsed === 'number' ? ctx.parsed : ctx.raw
            if (!props.currency) return ` ${value}`
            return ` ${formatAmountCompact(value, props.currency)}`
          },
        },
      },
    },
  }
})
</script>

<style scoped>
.orka-doughnut {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.orka-doughnut--static :deep(canvas) {
  pointer-events: none;
}

.orka-doughnut__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  padding: 22%;
  box-sizing: border-box;
  text-align: center;
  pointer-events: none;
}

.orka-doughnut__value {
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  line-height: 1;
}
</style>
