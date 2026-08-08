<template>
  <div
    class="salary-result-row"
    :class="{
      'salary-result-row--strong': strong,
      'salary-result-row--highlight': highlight,
    }"
  >
    <span class="salary-result-row__label">{{ label }}</span>
    <span
      class="salary-result-row__value font-mono-amount"
      :class="{
        'salary-result-row__value--deduction': deduction,
        'salary-result-row__value--credit': credit,
        'salary-result-row__value--muted': muted,
      }"
    >
      {{ formatted }}
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatAmount } from '@/utils/format'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: Number, required: true },
  deduction: { type: Boolean, default: false },
  credit: { type: Boolean, default: false },
  muted: { type: Boolean, default: false },
  highlight: { type: Boolean, default: false },
  strong: { type: Boolean, default: false },
})

const formatted = computed(() => {
  const amount = formatAmount(Math.abs(props.value), 'CRC')
  if (props.deduction && props.value > 0) return `-${amount}`
  if (props.credit && props.value > 0) return `+${amount}`
  return amount
})
</script>

<style scoped>
.salary-result-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
}

.salary-result-row--strong .salary-result-row__label,
.salary-result-row--strong .salary-result-row__value {
  font-weight: var(--font-weight-semibold);
}

.salary-result-row--highlight {
  background: var(--color-primary-muted);
  margin-inline: -16px;
  padding-inline: 16px;
  border-radius: var(--radius-sm);
}

.salary-result-row__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.salary-result-row__value {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  text-align: right;
}

.salary-result-row__value--deduction {
  color: var(--color-expense);
}

.salary-result-row__value--credit {
  color: var(--color-income);
}

.salary-result-row__value--muted {
  color: var(--color-text-muted);
}
</style>
