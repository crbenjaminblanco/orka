<template>
  <article
    class="account-card"
    :class="{ 'account-card--inactive': !account.activo, 'account-card--cash': !hasBillingCycle }"
  >
    <div class="account-card__accent" />
    <div class="account-card__body">
      <h3 class="account-card__name">{{ account.nombre }}</h3>

      <div class="account-card__meta">
        <dl v-if="hasBillingCycle" class="account-card__dates">
          <div class="account-card__date">
            <dt class="account-card__label">{{ t('accounts.cutOffShort') }}</dt>
            <dd class="account-card__value font-mono-amount">
              {{ formatBillingDayValue(account.fecha_corte) }}
            </dd>
          </div>
          <div class="account-card__date">
            <dt class="account-card__label">{{ t('accounts.paymentShort') }}</dt>
            <dd class="account-card__value font-mono-amount">
              {{ formatBillingDayValue(account.fecha_pago) }}
            </dd>
          </div>
        </dl>

        <p v-else class="account-card__cash-note">{{ t('accounts.noBillingCycle') }}</p>
      </div>

      <p class="account-card__currencies">{{ account.monedas.join(' / ') }}</p>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatBillingDayValue } from '@/utils/format'

const props = defineProps({
  account: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()

const hasBillingCycle = computed(() => props.account.fecha_corte != null)
</script>

<style scoped>
.account-card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  text-align: center;
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .account-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }
}

.account-card--inactive {
  opacity: 0.65;
}

.account-card__accent {
  height: 3px;
  background: linear-gradient(90deg, var(--color-primary), var(--color-accent));
}

.account-card--cash .account-card__accent {
  background: var(--color-text-muted);
}

.account-card__body {
  padding: 16px;
}

.account-card__name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  margin: 0 0 14px;
}

.account-card__meta {
  display: flex;
  align-items: center;
  min-height: 58px;
  margin: 0 0 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-border-subtle);
}

.account-card__dates {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  width: 100%;
  margin: 0;
}

.account-card__date {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.account-card__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin: 0;
}

.account-card__value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin: 0;
}

.account-card__cash-note {
  width: 100%;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
  text-align: center;
}

.account-card__currencies {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-text-secondary);
  margin: 0;
}
</style>
