<template>
  <section class="flow-highlights" :aria-label="t('home.periodFlowHint')">
    <button
      type="button"
      class="flow-highlights__tile flow-highlights__tile--income"
      :aria-label="`${resolvedIncomeLabel}: ${formatAmountCompact(income, currency)}, ${t('home.movements', { count: incomeCount })}`"
      @click="$emit('detail')"
    >
      <p class="flow-highlights__label">{{ resolvedIncomeLabel }}</p>
      <p class="flow-highlights__amount font-mono-amount">
        {{ formatAmountCompact(income, currency) }}
      </p>
    </button>

    <button
      type="button"
      class="flow-highlights__tile flow-highlights__tile--expense"
      :aria-label="`${resolvedExpenseLabel}: ${formatAmountCompact(expense, currency)}, ${t('home.movements', { count: expenseCount })}`"
      @click="$emit('detail')"
    >
      <p class="flow-highlights__label">{{ resolvedExpenseLabel }}</p>
      <p class="flow-highlights__amount font-mono-amount">
        {{ formatAmountCompact(expense, currency) }}
      </p>
    </button>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatAmountCompact } from '@/utils/format'

const props = defineProps({
  income: { type: Number, default: 0 },
  expense: { type: Number, default: 0 },
  incomeCount: { type: Number, default: 0 },
  expenseCount: { type: Number, default: 0 },
  currency: { type: String, default: 'CRC' },
  incomeLabel: { type: String, default: '' },
  expenseLabel: { type: String, default: '' },
})

defineEmits(['detail'])

const { t } = useI18n()

const resolvedIncomeLabel = computed(() => props.incomeLabel || t('home.income'))
const resolvedExpenseLabel = computed(() => props.expenseLabel || t('home.expenses'))
</script>

<style scoped>
.flow-highlights {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--layout-gap);
}

.flow-highlights__tile {
  --tile-accent: var(--color-primary);

  appearance: none;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  min-height: 5.5rem;
  padding: var(--layout-card-padding);
  border-radius: var(--layout-card-radius);
  border: 1px solid color-mix(in srgb, var(--tile-accent) 18%, var(--color-border-subtle));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-1);
  text-align: left;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background:
    radial-gradient(
      ellipse 90% 80% at 100% 0%,
      color-mix(in srgb, var(--tile-accent) 18%, transparent),
      transparent 55%
    ),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--tile-accent) 10%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 55%
    );
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--tile-accent) 10%, transparent),
    var(--shadow-sm);
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.flow-highlights__tile::before {
  content: '';
  position: absolute;
  inset-block: 14% 14%;
  inset-inline-start: 0;
  width: 3px;
  border-radius: 0 2px 2px 0;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--tile-accent) 35%, transparent),
    var(--tile-accent)
  );
  opacity: 0.9;
  pointer-events: none;
}

.flow-highlights__tile:active {
  transform: scale(0.985);
}

@media (hover: hover) and (pointer: fine) {
  .flow-highlights__tile:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--tile-accent) 28%, var(--color-border));
    box-shadow:
      0 14px 28px color-mix(in srgb, var(--tile-accent) 14%, transparent),
      var(--shadow-md);
  }
}

.flow-highlights__tile:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.flow-highlights__tile--income {
  --tile-accent: var(--color-income);
}

.flow-highlights__tile--expense {
  --tile-accent: var(--color-expense);
}

.flow-highlights__label {
  margin: 0;
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--tile-accent);
}

.flow-highlights__amount {
  margin: 0;
  font-size: var(--font-size-amount-card);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
  color: var(--color-text);
}

@media (prefers-reduced-motion: reduce) {
  .flow-highlights__tile {
    transition: none;
  }

  .flow-highlights__tile:active,
  .flow-highlights__tile:hover {
    transform: none;
  }
}
</style>
