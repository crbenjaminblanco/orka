<template>
  <div
    class="currency-filter"
    role="tablist"
    :aria-label="t('home.currencyFilter')"
  >
    <span class="currency-filter__label">{{ t('home.currencyFilterLabel') }}</span>
    <div class="currency-filter__chips">
      <button
        v-for="opt in options"
        :key="opt.id"
        type="button"
        role="tab"
        class="currency-filter__chip"
        :class="{ 'currency-filter__chip--active': opt.id === currencyTab }"
        :aria-selected="opt.id === currencyTab"
        :title="opt.hint"
        :aria-label="opt.fullLabel"
        @click="setCurrencyTab(opt.id)"
      >
        {{ opt.label }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  useCurrencyFilter,
} from '@/composables/useCurrencyFilter'

const { t } = useI18n()
const { currencyTab, setCurrencyTab } = useCurrencyFilter()

const options = computed(() => [
  {
    id: CURRENCY_FILTER_TOTAL,
    label: t('settings.currencyConvertCrcShort'),
    fullLabel: t('settings.currencyConvertCrc'),
    hint: t('home.currencyTotalHint'),
  },
  {
    id: CURRENCY_FILTER_USD_ALL,
    label: t('settings.currencyConvertUsdShort'),
    fullLabel: t('settings.currencyConvertUsd'),
    hint: t('home.currencyUsdAllHint'),
  },
  {
    id: 'CRC',
    label: 'CRC',
    fullLabel: t('settings.currencyOnlyCrc'),
    hint: t('home.currencyCrcHint'),
  },
  {
    id: 'USD',
    label: 'USD',
    fullLabel: t('settings.currencyOnlyUsd'),
    hint: t('home.currencyUsdHint'),
  },
])
</script>

<style scoped>
.currency-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.currency-filter__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.currency-filter__chips {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: var(--radius-full);
  background: var(--color-bg-muted);
  border: 1px solid var(--color-border-subtle);
}

.currency-filter__chip {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  min-height: 40px;
  padding: 8px 12px;
  border-radius: var(--radius-full);
  cursor: pointer;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.currency-filter__chip--active {
  background: var(--color-bg-elevated);
  color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}
</style>
