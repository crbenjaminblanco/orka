<template>
  <span
    class="amount-display"
    :class="[`amount-display--${type}`, { 'amount-display--large': large }]"
  >
    <span class="amount-display__primary font-mono-amount">
      {{ prefix }}{{ formatAmountCompact(amount, currency) }}
    </span>
    <span
      v-if="showCrc"
      class="amount-display__crc font-mono-amount"
    >
      ≈ {{ formatAmountCompact(resolvedCrc, 'CRC') }}
    </span>
    <span
      v-if="showNative"
      class="amount-display__native font-mono-amount"
    >
      {{ formatAmountCompact(nativeAmount, nativeCurrency) }}
    </span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { formatAmountCompact } from '@/utils/format'
import { useFxRate, toCrc } from '@/composables/useFxRate'

const props = defineProps({
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  type: {
    type: String,
    default: 'expense',
    validator: (v) => ['expense', 'income', 'loan'].includes(v),
  },
  large: { type: Boolean, default: false },
  /** Backend-computed CRC (preferred). */
  crcAmount: { type: Number, default: null },
  /** Show CRC equivalent under foreign currency when available */
  showCrcEquivalent: { type: Boolean, default: true },
  /** Original amount when primary is a converted total. */
  nativeAmount: { type: Number, default: null },
  nativeCurrency: { type: String, default: '' },
})

const { rate } = useFxRate()

const prefix = computed(() => (props.type === 'income' ? '+' : '-'))

const resolvedCrc = computed(() => {
  if (props.crcAmount != null) return props.crcAmount
  return toCrc(props.amount, props.currency, rate.value)
})

const showCrc = computed(
  () =>
    props.showCrcEquivalent &&
    props.currency !== 'CRC' &&
    resolvedCrc.value != null,
)

const showNative = computed(() => {
  const native = String(props.nativeCurrency || '').trim()
  if (!native || native === props.currency) return false
  return Number(props.nativeAmount) > 0
})
</script>

<style scoped>
.amount-display {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-meta);
  white-space: nowrap;
  min-width: 0;
  max-width: 100%;
}

.amount-display__primary {
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.amount-display__crc,
.amount-display__native {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  line-height: 1.2;
  opacity: 0.9;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.amount-display--large {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.amount-display--large .amount-display__crc,
.amount-display--large .amount-display__native {
  font-size: var(--font-size-xs);
}

.amount-display--expense { color: var(--color-expense); }
.amount-display--loan { color: var(--color-loan); }
.amount-display--income { color: var(--color-income); }

.amount-display--expense .amount-display__crc,
.amount-display--loan .amount-display__crc,
.amount-display--income .amount-display__crc,
.amount-display--expense .amount-display__native,
.amount-display--loan .amount-display__native,
.amount-display--income .amount-display__native {
  color: var(--color-text-muted);
}
</style>
