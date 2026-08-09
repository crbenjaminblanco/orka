<template>
  <article class="balance-card">
    <div class="balance-card__header">
      <span class="balance-card__currency">{{ currency }}</span>
      <div class="balance-card__totals">
        <span
          class="balance-card__total font-mono-amount"
          :class="total >= 0 ? 'balance-card__total--positive' : 'balance-card__total--negative'"
        >
          {{ formatAmount(Math.abs(total), currency) }}
        </span>
        <span v-if="crcTotal != null" class="balance-card__crc font-mono-amount">
          ≈ {{ formatAmount(Math.abs(crcTotal), 'CRC') }}
        </span>
      </div>
    </div>
    <p class="balance-card__hint">
      {{ total >= 0 ? t('home.inFavor') : t('home.against') }}
    </p>
    <div class="balance-card__breakdown">
      <span class="balance-card__item balance-card__item--income font-mono-amount">
        +{{ formatAmount(breakdown.income, currency) }}
      </span>
      <span class="balance-card__item balance-card__item--expense font-mono-amount">
        -{{ formatAmount(breakdown.expense, currency) }}
      </span>
      <span class="balance-card__item balance-card__item--loan font-mono-amount">
        -{{ formatAmount(breakdown.loan, currency) }}
      </span>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatAmount } from '@/utils/format'

const props = defineProps({
  currency: { type: String, required: true },
  total: { type: Number, required: true },
  /** Backend-computed CRC equivalent for non-CRC totals. */
  totalCrc: { type: Number, default: null },
  breakdown: {
    type: Object,
    required: true,
    validator: (v) => 'income' in v && 'expense' in v && 'loan' in v,
  },
})

const { t } = useI18n()

const crcTotal = computed(() => {
  if (props.currency !== 'USD') return null
  return props.totalCrc
})
</script>

<style scoped>
.balance-card {
  box-sizing: border-box;
  min-height: calc(var(--layout-row-height) * 2);
  background:
    linear-gradient(145deg, color-mix(in srgb, var(--color-primary-muted) 55%, white), var(--color-bg-elevated) 42%),
    var(--color-bg-elevated);
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 20px;
  box-shadow:
    0 10px 28px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  padding: 18px var(--layout-card-padding);
  margin-bottom: var(--layout-gap);
  transition:
    box-shadow var(--duration-normal) var(--ease-out),
    transform var(--duration-normal) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .balance-card:hover {
    box-shadow: var(--shadow-md);
    transform: translateY(-1px);
  }
}

.balance-card__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.balance-card__currency {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.balance-card__totals {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
}

.balance-card__total {
  font-size: var(--font-size-amount-card);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  min-width: 0;
  text-align: right;
  overflow-wrap: anywhere;
}

.balance-card__crc {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

.balance-card__total--positive { color: var(--color-income); }
.balance-card__total--negative { color: var(--color-expense); }

.balance-card__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin: 4px 0 14px;
  text-align: right;
}

.balance-card__breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--color-border-subtle);
  font-size: var(--font-size-sm);
}

.balance-card__item--income { color: var(--color-income); }
.balance-card__item--expense,
.balance-card__item--loan { color: var(--color-text-secondary); }
</style>
