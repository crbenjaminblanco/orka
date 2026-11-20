<template>
  <article
    class="account-card"
    :class="{
      'account-card--inactive': !account.activo,
      [`account-card--${tipo}`]: true,
      [`account-card--color-${cardColor}`]: Boolean(cardColor),
    }"
  >
    <div class="account-card__face">
      <header class="account-card__top">
        <span class="account-card__chip" aria-hidden="true" />
        <span class="account-card__kind">{{ kindLabel }}</span>
      </header>

      <div class="account-card__main">
        <h3 class="account-card__name">{{ displayName }}</h3>
        <p class="account-card__currencies">{{ account.monedas.join(' · ') }}</p>
      </div>

      <footer class="account-card__footer">
        <template v-if="tipo === 'credito'">
          <div class="account-card__stat">
            <span class="account-card__label">{{ t('accounts.cutOffShort') }}</span>
            <span class="account-card__value font-mono-amount">
              {{ formatBillingDayValue(account.fecha_corte) }}
            </span>
          </div>
          <div class="account-card__stat">
            <span class="account-card__label">{{ t('accounts.paymentShort') }}</span>
            <span class="account-card__value font-mono-amount">
              {{ formatBillingDayValue(account.fecha_pago) }}
            </span>
          </div>
          <div class="account-card__stat">
            <span class="account-card__label">{{ t('accounts.dueShort') }}</span>
            <span class="account-card__value font-mono-amount">
              {{ formatBillingDayValue(account.fecha_limite) }}
            </span>
          </div>
        </template>
        <p v-else class="account-card__cash-note">{{ t('accounts.noBillingCycle') }}</p>
      </footer>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatBillingDayValue } from '@/utils/format'
import { formatAccountName, resolveAccountTipo } from '@/utils/accounts'

const props = defineProps({
  account: {
    type: Object,
    required: true,
  },
})

const { t } = useI18n()

const CARD_COLORS = new Set(['rojo'])

const tipo = computed(() => resolveAccountTipo(props.account))

const cardColor = computed(() => {
  const raw = String(props.account?.color || '').trim().toLowerCase()
  return CARD_COLORS.has(raw) ? raw : ''
})

const displayName = computed(() => formatAccountName(props.account.nombre, t))

const kindLabel = computed(() => {
  if (tipo.value === 'credito') return t('accounts.creditCard')
  if (tipo.value === 'efectivo') return t('accounts.cashWallet')
  return t('accounts.debitAccount')
})
</script>

<style scoped>
.account-card {
  box-sizing: border-box;
  width: 100%;
  min-height: 5.25rem;
  border-radius: var(--layout-card-radius);
  overflow: hidden;
  border: 1px solid transparent;
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--color-primary) 10%, transparent),
    var(--shadow-sm);
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .account-card:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-md);
  }
}

.account-card--inactive {
  opacity: 0.6;
}

.account-card__face {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-2);
  box-sizing: border-box;
  min-height: 5.25rem;
  padding: 12px 14px;
  color: var(--color-text-inverse);
}

/* Credit cards — ocean / teal */
.account-card--credito .account-card__face {
  background:
    radial-gradient(ellipse 80% 70% at 100% 0%, rgb(125 211 199 / 0.28), transparent 55%),
    linear-gradient(135deg, #0b4f6c 0%, #0a3a52 48%, #083042 100%);
}

/* Debit — slate bank look, distinct from credit */
.account-card--debito .account-card__face {
  background:
    radial-gradient(ellipse 70% 60% at 0% 100%, rgb(148 163 184 / 0.22), transparent 50%),
    linear-gradient(135deg, #334155 0%, #1e293b 52%, #0f172a 100%);
  border: 1px solid color-mix(in srgb, #94a3b8 28%, transparent);
}

.account-card--debito .account-card__chip {
  background: linear-gradient(145deg, #cbd5e1 0%, #94a3b8 55%, #64748b 100%);
}

/* BAC debit — red card */
.account-card--color-rojo .account-card__face {
  background:
    radial-gradient(ellipse 80% 70% at 100% 0%, rgb(252 165 165 / 0.28), transparent 55%),
    linear-gradient(135deg, #c81e1e 0%, #9f1239 48%, #7f1d1d 100%);
  border: 1px solid color-mix(in srgb, #fecaca 22%, transparent);
}

.account-card--color-rojo .account-card__chip {
  background: linear-gradient(145deg, #f0d78c 0%, #c9a227 55%, #a68516 100%);
}

/* Cash / wallet — light surface */
.account-card--efectivo .account-card__face {
  color: var(--color-text);
  background:
    linear-gradient(135deg, var(--color-bg-elevated), var(--color-primary-muted));
  border: 1px solid var(--color-border);
}

.account-card--efectivo .account-card__chip {
  background: linear-gradient(145deg, var(--color-accent-soft), var(--color-accent));
}

.account-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: 0;
}

.account-card__chip {
  width: 26px;
  height: 18px;
  border-radius: 4px;
  background:
    linear-gradient(145deg, #f0d78c 0%, #c9a227 55%, #a68516 100%);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.25);
  flex-shrink: 0;
}

.account-card__kind {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  opacity: 0.78;
}

.account-card__main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.account-card__name {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
}

.account-card__currencies {
  margin: 0;
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.04em;
  opacity: 0.8;
}

.account-card__footer {
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  gap: 12px;
  min-height: 0;
}

.account-card__stat {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 3.5rem;
}

.account-card__label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  opacity: 0.65;
}

.account-card__value {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1;
}

.account-card__cash-note {
  margin: 0;
  font-size: var(--font-size-meta);
  opacity: 0.75;
}

@media (min-width: 640px) {
  .account-card,
  .account-card__face {
    min-height: 4.75rem;
  }

  .account-card__face {
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: center;
    column-gap: var(--space-4);
    row-gap: 0;
    padding: 12px 16px;
  }

  .account-card__top {
    flex: 0 0 auto;
    width: auto;
    min-width: 4.25rem;
  }

  .account-card__main {
    flex: 1 1 auto;
    min-width: 0;
  }

  .account-card__footer {
    flex: 0 0 auto;
    margin-inline-start: auto;
    align-items: center;
  }
}
</style>
