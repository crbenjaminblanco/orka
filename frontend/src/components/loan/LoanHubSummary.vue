<template>
  <button
    type="button"
    class="loan-hub"
    :class="`loan-hub--${variant}`"
    :aria-labelledby="titleId"
    @click="goToLoans"
  >
    <div class="loan-hub__glow" aria-hidden="true" />

    <div class="loan-hub__main">
      <div class="loan-hub__copy">
        <p :id="titleId" class="loan-hub__kicker">
          <ion-icon
            class="loan-hub__kicker-icon"
            :icon="kickerIcon"
            aria-hidden="true"
          />
          {{ kicker }}
        </p>
        <p class="loan-hub__label">{{ t('charts.loan.balanceCenter') }}</p>
        <p class="loan-hub__value font-mono-amount">
          {{ formatAmount(totalBalance, currency) }}
        </p>
        <p class="loan-hub__hint">{{ hint }}</p>
      </div>

      <div
        class="loan-hub__ring"
        role="img"
        :aria-label="ringAria"
      >
        <svg class="loan-hub__svg" viewBox="0 0 120 120">
          <circle
            class="loan-hub__track"
            cx="60"
            cy="60"
            :r="radius"
            fill="none"
            :stroke-width="stroke"
          />
          <circle
            class="loan-hub__arc"
            cx="60"
            cy="60"
            :r="radius"
            fill="none"
            :stroke-width="stroke"
            stroke-linecap="round"
            :stroke-dasharray="dash"
            :stroke-dashoffset="0"
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div class="loan-hub__ring-center">
          <span class="loan-hub__ring-pct font-mono-amount">{{ Math.round(paidPct) }}%</span>
          <span class="loan-hub__ring-label">{{ t('loans.hub.paid') }}</span>
        </div>
      </div>
    </div>

    <ul
      class="loan-hub__stats"
      :class="{ 'loan-hub__stats--two': isMortgage || isZero }"
    >
      <li class="loan-hub__stat">
        <span class="loan-hub__stat-label">{{ countLabel }}</span>
        <span class="loan-hub__stat-value font-mono-amount">{{ count }}</span>
      </li>
      <template v-if="isMortgage">
        <li class="loan-hub__stat">
          <span class="loan-hub__stat-label">{{ t('loans.hub.installments') }}</span>
          <span class="loan-hub__stat-value font-mono-amount">{{ installmentProgress }}</span>
        </li>
      </template>
      <template v-else-if="isZero">
        <li class="loan-hub__stat">
          <span class="loan-hub__stat-label">{{ t('loans.hub.periodPrincipal') }}</span>
          <span class="loan-hub__stat-value font-mono-amount">
            {{ formatAmountCompact(periodPrincipal, currency) }}
          </span>
        </li>
      </template>
      <template v-else>
        <li class="loan-hub__stat">
          <span class="loan-hub__stat-label">{{ t('loans.hub.periodPrincipal') }}</span>
          <span class="loan-hub__stat-value font-mono-amount">
            {{ formatAmountCompact(periodPrincipal, currency) }}
          </span>
        </li>
        <li class="loan-hub__stat">
          <span class="loan-hub__stat-label">{{ t('loans.hub.periodInterest') }}</span>
          <span class="loan-hub__stat-value font-mono-amount">
            {{ formatAmountCompact(periodInterest, currency) }}
          </span>
        </li>
      </template>
    </ul>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { homeOutline, pricetagOutline, walletOutline } from 'ionicons/icons'
import { formatAmount, formatAmountCompact } from '@/utils/format'
import { buildLoanProgressChartSegments } from '@/utils/tabCharts'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'

const props = defineProps({
  items: { type: Array, default: () => [] },
  currencyTab: { type: String, default: CURRENCY_FILTER_TOTAL },
  currency: { type: String, default: 'CRC' },
  /** Period installment interest total for this hub scope. */
  periodInterest: { type: Number, default: 0 },
  /** Period installment principal (capital) total for this hub scope. */
  periodPrincipal: { type: Number, default: 0 },
  /** consumer: interest-bearing · zero: tasa 0 · mortgage: housing */
  variant: {
    type: String,
    default: 'debts',
    validator: (v) => ['debts', 'zero', 'mortgage'].includes(v),
  },
})

const { t } = useI18n()
const router = useRouter()

function goToLoans() {
  router.push('/tabs/loans')
}

const radius = 44
const stroke = 8
const circumference = 2 * Math.PI * radius

const isMortgage = computed(() => props.variant === 'mortgage')
const isZero = computed(() => props.variant === 'zero')

const titleId = computed(() => {
  if (isMortgage.value) return 'loan-hub-mortgage-title'
  if (isZero.value) return 'loan-hub-zero-title'
  return 'loan-hub-debts-title'
})

const kicker = computed(() => {
  if (isMortgage.value) return t('loans.hub.mortgageKicker')
  if (isZero.value) return t('loans.hub.zeroKicker')
  return t('loans.hub.kicker')
})

const kickerIcon = computed(() => {
  if (isMortgage.value) return homeOutline
  if (isZero.value) return pricetagOutline
  return walletOutline
})

const hint = computed(() => {
  if (isMortgage.value) return t('loans.hub.mortgageHint', { count: count.value })
  if (isZero.value) return t('loans.hub.zeroHint', { count: count.value })
  return t('loans.hub.hint', { count: count.value })
})

const countLabel = computed(() => {
  if (isMortgage.value) return t('loans.hub.mortgageCount')
  if (isZero.value) return t('loans.hub.zeroCount')
  return t('loans.hub.count')
})

/** Mortgage schedule progress: current / total installments. */
const installmentProgress = computed(() => {
  const item =
    props.items.find(
      (entry) =>
        Number.isFinite(Number(entry?.cuota_numero)) &&
        Number.isFinite(Number(entry?.cuotas_totales)) &&
        Number(entry.cuotas_totales) > 0,
    ) || props.items[0]

  const current = Number(item?.cuota_numero)
  const total = Number(item?.cuotas_totales)
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) return '—'
  return `${current}/${total}`
})

const ringAria = computed(() => {
  const pct = Math.round(paidPct.value)
  if (isMortgage.value) return t('loans.hub.mortgageRingAria', { pct })
  if (isZero.value) return t('loans.hub.zeroRingAria', { pct })
  return t('loans.hub.ringAria', { pct })
})

const progress = computed(() =>
  buildLoanProgressChartSegments(props.items, { currencyTab: props.currencyTab }),
)

const totalBalance = computed(() => progress.value.total)
const count = computed(() => progress.value.segments.length)

const totalPaid = computed(() => {
  const sum = progress.value.segments.reduce((acc, s) => acc + (Number(s.paid) || 0), 0)
  return Math.round(sum * 100) / 100
})

const totalCredit = computed(() => {
  const sum = progress.value.segments.reduce((acc, s) => acc + (Number(s.credit) || 0), 0)
  return Math.round(sum * 100) / 100
})

const paidPct = computed(() => {
  if (totalCredit.value <= 0) return 0
  return Math.min(100, (totalPaid.value / totalCredit.value) * 100)
})

const dash = computed(() => {
  const len = (paidPct.value / 100) * circumference
  return `${len} ${circumference - len}`
})
</script>

<style scoped>
.loan-hub {
  --loan-hub-accent: var(--color-loan);
  --loan-hub-accent-muted: var(--color-loan-muted, var(--color-primary-muted));

  appearance: none;
  display: block;
  width: 100%;
  margin: 0;
  text-align: start;
  font: inherit;
  color: inherit;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  isolation: isolate;
  border-radius: 18px;
  padding: 14px 14px 12px;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--loan-hub-accent) 12%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 48%,
      color-mix(in srgb, var(--color-accent) 6%, var(--color-bg-elevated))
    );
  border: 1px solid color-mix(in srgb, var(--loan-hub-accent) 16%, var(--color-border));
  box-shadow:
    var(--shadow-sm),
    inset 0 1px 0 color-mix(in srgb, var(--color-bg-elevated) 65%, transparent);
  backdrop-filter: blur(12px) saturate(1.2);
  -webkit-backdrop-filter: blur(12px) saturate(1.2);
  animation: loan-hub-rise var(--duration-normal) var(--ease-out);
  transition: transform var(--duration-fast) var(--ease-out);
}

.loan-hub:active {
  transform: scale(0.985);
}

.loan-hub--mortgage {
  --loan-hub-accent: var(--color-primary);
  --loan-hub-accent-muted: var(--color-primary-muted);
}

.loan-hub--zero {
  --loan-hub-accent: var(--color-accent);
  --loan-hub-accent-muted: var(--color-accent-muted, var(--color-primary-muted));
}

.loan-hub__glow {
  position: absolute;
  inset: -45% -25% auto auto;
  width: min(55%, 12rem);
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--color-accent) 22%, transparent),
    transparent 70%
  );
  pointer-events: none;
  z-index: 0;
}

.loan-hub--mortgage .loan-hub__glow {
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--color-primary) 20%, transparent),
    transparent 70%
  );
}

.loan-hub--zero .loan-hub__glow {
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--color-accent) 22%, transparent),
    transparent 70%
  );
}

.loan-hub__main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.loan-hub__copy {
  min-width: 0;
  flex: 1;
}

.loan-hub__kicker {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0 0 4px;
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--loan-hub-accent);
}

.loan-hub__kicker-icon {
  font-size: var(--font-size-meta);
  flex-shrink: 0;
}

.loan-hub__label {
  margin: 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
}

.loan-hub__value {
  margin: 2px 0 0;
  font-size: var(--font-size-amount-tile);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--loan-hub-accent);
  line-height: 1.05;
}

.loan-hub__hint {
  margin: 4px 0 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-secondary);
}

.loan-hub__ring {
  position: relative;
  width: 4.75rem;
  flex-shrink: 0;
  aspect-ratio: 1;
}

.loan-hub__svg {
  width: 100%;
  height: 100%;
}

.loan-hub__track {
  stroke: color-mix(in srgb, var(--loan-hub-accent) 12%, var(--color-bg-inset));
}

.loan-hub__arc {
  stroke: var(--loan-hub-accent);
  transition: stroke-dasharray var(--duration-normal) var(--ease-out);
}

.loan-hub__ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  padding: 18%;
  box-sizing: border-box;
  text-align: center;
  overflow: hidden;
}

.loan-hub__ring-pct {
  font-size: 0.6875rem;
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  line-height: 1;
}

.loan-hub__ring-label {
  font-size: 0.5625rem;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  line-height: 1.05;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loan-hub__stats {
  position: relative;
  z-index: 1;
  list-style: none;
  margin: 0;
  padding: 3px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--color-bg-muted) 55%, transparent);
  border: 1px solid var(--color-border-subtle);
}

.loan-hub__stats--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.loan-hub__stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 7px 8px;
  border-radius: 10px;
  background: transparent;
  border: none;
}

.loan-hub__stat:not(:last-child) {
  box-shadow: 1px 0 0 var(--color-border-subtle);
}

.loan-hub__stat-label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.loan-hub__stat-value {
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@keyframes loan-hub-rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (min-width: 640px) {
  .loan-hub {
    padding: 14px 16px 12px;
  }

  .loan-hub__value {
    font-size: var(--font-size-xl);
  }

  .loan-hub__ring {
    width: 5.25rem;
  }

  .loan-hub__ring-pct {
    font-size: var(--font-size-xs);
  }

  .loan-hub__ring-label {
    font-size: 0.625rem;
  }

  .loan-hub__stat-value {
    font-size: var(--font-size-body);
  }
}

@media (prefers-reduced-motion: reduce) {
  .loan-hub,
  .loan-hub__arc {
    animation: none;
    transition: none;
  }
}
</style>
