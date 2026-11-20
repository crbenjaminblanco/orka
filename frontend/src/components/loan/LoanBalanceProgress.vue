<template>
  <article class="loan-progress-panel">
    <header class="loan-progress-panel__header">
      <div class="loan-progress-panel__titles">
        <h2 class="loan-progress-panel__title">{{ title }}</h2>
        <p v-if="subtitle" class="loan-progress-panel__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.modes" class="loan-progress-panel__modes">
        <slot name="modes" />
      </div>
    </header>

    <EmptyState
      v-if="!rows.length"
      class="loan-progress-panel__empty"
      :message="emptyMessage"
      :icon="walletOutline"
    />

    <div v-else class="loan-progress-panel__hero">
      <span class="loan-progress-panel__hero-label">{{ centerLabel }}</span>
      <p class="loan-progress-panel__hero-value font-mono-amount">
        {{ formatAmountCompact(total, currency) }}
      </p>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { walletOutline } from 'ionicons/icons'
import EmptyState from '@/components/ui/EmptyState.vue'
import { formatAmountCompact } from '@/utils/format'
import { buildLoanProgressRows } from '@/utils/tabCharts'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  centerLabel: { type: String, required: true },
  emptyMessage: { type: String, required: true },
  items: { type: Array, default: () => [] },
  currencyTab: { type: String, default: CURRENCY_FILTER_TOTAL },
  currency: { type: String, default: 'CRC' },
})

const built = computed(() =>
  buildLoanProgressRows(props.items, { currencyTab: props.currencyTab }),
)

const rows = computed(() => built.value.rows)
const total = computed(() => built.value.total)
</script>

<style scoped>
.loan-progress-panel {
  box-sizing: border-box;
  background:
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 50%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 52%
    );
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 18px;
  box-shadow: var(--shadow-sm);
  padding: 12px;
  margin-bottom: 12px;
}

.loan-progress-panel__header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
}

.loan-progress-panel__title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

.loan-progress-panel__subtitle {
  display: none;
}

.loan-progress-panel__modes {
  min-width: 0;
}

.loan-progress-panel__empty {
  padding: 4px 0;
}

.loan-progress-panel__hero {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--color-bg-elevated) 90%, transparent);
  border: 1px solid var(--color-border-subtle);
}

.loan-progress-panel__hero-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.loan-progress-panel__hero-value {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-loan);
  line-height: 1.1;
}

@media (min-width: 640px) {
  .loan-progress-panel {
    padding: 14px;
  }

  .loan-progress-panel__subtitle {
    display: block;
    margin: 2px 0 0;
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
  }
}
</style>
