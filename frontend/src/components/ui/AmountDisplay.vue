<template>
  <span
    class="amount-display font-mono-amount"
    :class="[`amount-display--${type}`, { 'amount-display--large': large }]"
  >
    {{ prefix }}{{ formatAmount(amount, currency) }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { formatAmount } from '@/utils/format'

const props = defineProps({
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  type: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
  large: { type: Boolean, default: false },
})

const prefix = computed(() => (props.type === 'income' ? '+' : '-'))
</script>

<style scoped>
.amount-display {
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
  white-space: nowrap;
}

.amount-display--large {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.amount-display--expense { color: var(--color-expense); }
.amount-display--loan { color: var(--color-loan); }
.amount-display--income { color: var(--color-income); }
</style>
