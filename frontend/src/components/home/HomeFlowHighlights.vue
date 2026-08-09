<template>
  <section class="flow-highlights" :aria-label="t('home.periodFlow')">
    <button
      type="button"
      class="flow-highlights__tile flow-highlights__tile--income"
      @click="go('/tabs/income')"
    >
      <div class="flow-highlights__glow" aria-hidden="true" />
      <header class="flow-highlights__head">
        <span class="flow-highlights__badge" aria-hidden="true">
          <ion-icon :icon="trendingUpOutline" />
        </span>
        <span class="flow-highlights__count">
          {{ t('home.movements', { count: incomeCount }) }}
        </span>
      </header>
      <p class="flow-highlights__amount font-mono-amount">
        {{ formatAmountCompact(income, currency) }}
      </p>
      <p class="flow-highlights__label">{{ t('home.income') }}</p>
    </button>

    <button
      type="button"
      class="flow-highlights__tile flow-highlights__tile--expense"
      @click="go('/tabs/expenses')"
    >
      <div class="flow-highlights__glow" aria-hidden="true" />
      <header class="flow-highlights__head">
        <span class="flow-highlights__badge" aria-hidden="true">
          <ion-icon :icon="trendingDownOutline" />
        </span>
        <span class="flow-highlights__count">
          {{ t('home.movements', { count: expenseCount }) }}
        </span>
      </header>
      <p class="flow-highlights__amount font-mono-amount">
        {{ formatAmountCompact(expense, currency) }}
      </p>
      <p class="flow-highlights__label">{{ t('home.expenses') }}</p>
    </button>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { trendingDownOutline, trendingUpOutline } from 'ionicons/icons'
import { formatAmountCompact } from '@/utils/format'

defineProps({
  income: { type: Number, default: 0 },
  expense: { type: Number, default: 0 },
  incomeCount: { type: Number, default: 0 },
  expenseCount: { type: Number, default: 0 },
  currency: { type: String, default: 'CRC' },
})

const { t } = useI18n()
const router = useRouter()

function go(path) {
  router.push(path)
}
</script>

<style scoped>
.flow-highlights {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.flow-highlights__tile {
  appearance: none;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  min-height: 7.25rem;
  padding: 14px 14px 12px;
  border-radius: 22px;
  border: 1px solid transparent;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  font: inherit;
  color: inherit;
  cursor: pointer;
  box-shadow:
    0 14px 30px color-mix(in srgb, var(--color-primary) 8%, transparent),
    var(--shadow-sm);
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.flow-highlights__tile:active {
  transform: scale(0.98);
}

.flow-highlights__tile--income {
  background:
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--color-income-muted) 85%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 58%
    );
  border-color: color-mix(in srgb, var(--color-income) 22%, var(--color-border));
}

.flow-highlights__tile--expense {
  background:
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--color-expense-muted) 85%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 58%
    );
  border-color: color-mix(in srgb, var(--color-expense) 22%, var(--color-border));
}

.flow-highlights__glow {
  position: absolute;
  width: 7rem;
  height: 7rem;
  border-radius: 50%;
  top: -2.4rem;
  right: -2rem;
  z-index: 0;
  pointer-events: none;
  filter: blur(2px);
}

.flow-highlights__tile--income .flow-highlights__glow {
  background: color-mix(in srgb, var(--color-income) 18%, transparent);
}

.flow-highlights__tile--expense .flow-highlights__glow {
  background: color-mix(in srgb, var(--color-expense) 18%, transparent);
}

.flow-highlights__head,
.flow-highlights__amount,
.flow-highlights__label {
  position: relative;
  z-index: 1;
}

.flow-highlights__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.flow-highlights__badge {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: var(--font-size-base);
  box-shadow: var(--shadow-sm);
}

.flow-highlights__tile--income .flow-highlights__badge {
  color: var(--color-income);
  background: color-mix(in srgb, var(--color-bg-elevated) 88%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-income) 24%, transparent);
}

.flow-highlights__tile--expense .flow-highlights__badge {
  color: var(--color-expense);
  background: color-mix(in srgb, var(--color-bg-elevated) 88%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-expense) 24%, transparent);
}

.flow-highlights__count {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  max-width: 55%;
  text-align: right;
  line-height: 1.2;
}

.flow-highlights__amount {
  margin: 0;
  font-size: var(--font-size-amount-tile);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flow-highlights__tile--income .flow-highlights__amount {
  color: var(--color-income);
}

.flow-highlights__tile--expense .flow-highlights__amount {
  color: var(--color-expense);
}

.flow-highlights__label {
  margin: 0;
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
}

@media (min-width: 640px) {
  .flow-highlights {
    gap: 12px;
  }

  .flow-highlights__tile {
    min-height: 8rem;
    padding: 16px;
    border-radius: 24px;
  }

  .flow-highlights__amount {
    font-size: var(--font-size-xl);
  }
}
</style>
