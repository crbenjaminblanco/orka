<template>
  <div
    class="chart-mode-filter"
    role="tablist"
    :aria-label="ariaLabel"
  >
    <button
      v-for="mode in modes"
      :key="mode.id"
      type="button"
      role="tab"
      class="chart-mode-filter__tab"
      :class="{ 'chart-mode-filter__tab--active': mode.id === modelValue }"
      :aria-selected="mode.id === modelValue"
      @click="$emit('update:modelValue', mode.id)"
    >
      {{ mode.label }}
    </button>
  </div>
</template>

<script setup>
defineProps({
  modes: {
    type: Array,
    default: () => [],
  },
  modelValue: {
    type: String,
    default: '',
  },
  ariaLabel: {
    type: String,
    default: '',
  },
})

defineEmits(['update:modelValue'])
</script>

<style scoped>
.chart-mode-filter {
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  gap: 2px;
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  padding: 3px;
  margin: 0;
  box-sizing: border-box;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-bg-muted) 72%, var(--color-bg-elevated));
  border: 1px solid var(--color-border-subtle);
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x;
}

.chart-mode-filter::-webkit-scrollbar {
  display: none;
}

.chart-mode-filter__tab {
  appearance: none;
  flex: 1 1 0;
  min-width: max-content;
  min-height: var(--layout-touch-target);
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.chart-mode-filter__tab:active {
  transform: scale(0.98);
}

.chart-mode-filter__tab--active {
  background: var(--color-bg-elevated);
  border-color: color-mix(in srgb, var(--color-primary) 22%, var(--color-border-subtle));
  color: var(--color-primary);
  box-shadow:
    0 4px 12px color-mix(in srgb, var(--color-primary) 10%, transparent),
    var(--shadow-sm);
}

@media (min-width: 640px) {
  .chart-mode-filter__tab {
    min-height: 36px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chart-mode-filter__tab {
    transition: none;
  }

  .chart-mode-filter__tab:active {
    transform: none;
  }
}
</style>
