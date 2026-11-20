<template>
  <button
    type="button"
    class="loan-hub"
    :class="`loan-hub--${variant}`"
    :aria-labelledby="titleId"
    @click="emit('open')"
  >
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
        <p class="loan-hub__value font-mono-amount">
          {{ formatAmountCompact(totalBalance, currency) }}
        </p>
      </div>

      <div class="loan-hub__ring">
        <OrkaDoughnut
          :segments="ringSegments"
          :center-text="`${Math.round(paidPct)}%`"
          :aria-label="ringAria"
          :currency="currency"
          :interactive="false"
          cutout="74%"
        />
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
import { IonIcon } from '@ionic/vue'
import { homeOutline, pricetagOutline, walletOutline } from 'ionicons/icons'
import { formatAmountCompact } from '@/utils/format'
import { buildLoanProgressChartSegments } from '@/utils/tabCharts'
import { CURRENCY_FILTER_TOTAL } from '@/constants/currencyFilter'
import OrkaDoughnut from '@/components/charts/OrkaDoughnut.vue'
import { useChartPalette, withAlpha } from '@/composables/useChartPalette'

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

const emit = defineEmits(['open'])
const { t } = useI18n()
const palette = useChartPalette()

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

const accentColor = computed(() => {
  const colors = palette.value
  if (isMortgage.value) return colors.primary
  if (isZero.value) return colors.accent
  return colors.loan
})

const ringSegments = computed(() => {
  const accent = accentColor.value
  const paid = Math.max(0, totalPaid.value)
  const rest = Math.max(0, totalCredit.value - paid)
  const segs = []
  if (paid > 0) segs.push({ label: t('loans.hub.paid'), value: paid, color: accent })
  if (rest > 0) {
    segs.push({
      label: t('loans.hub.remaining'),
      value: rest,
      color: withAlpha(accent, 0.2),
    })
  }
  if (!segs.length) {
    segs.push({
      label: t('loans.hub.remaining'),
      value: 1,
      color: withAlpha(accent, 0.2),
    })
  }
  return segs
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
  border-radius: var(--layout-card-radius);
  padding: var(--layout-card-padding);
  background:
    radial-gradient(
      ellipse 70% 65% at 100% 0%,
      color-mix(in srgb, var(--loan-hub-accent) 20%, transparent),
      transparent 55%
    ),
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--loan-hub-accent-muted) 70%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 52%
    );
  border: 1px solid color-mix(in srgb, var(--loan-hub-accent) 18%, var(--color-border-subtle));
  box-shadow:
    0 10px 26px color-mix(in srgb, var(--loan-hub-accent) 10%, transparent),
    var(--shadow-sm);
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.loan-hub::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 50%, transparent);
  opacity: 0.45;
}

.loan-hub:active {
  transform: scale(0.985);
}

@media (hover: hover) and (pointer: fine) {
  .loan-hub:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--loan-hub-accent) 30%, var(--color-border));
    box-shadow:
      0 16px 32px color-mix(in srgb, var(--loan-hub-accent) 14%, transparent),
      var(--shadow-md);
  }
}

.loan-hub--mortgage {
  --loan-hub-accent: var(--color-primary);
  --loan-hub-accent-muted: var(--color-primary-muted);
}

.loan-hub--zero {
  --loan-hub-accent: var(--color-accent);
  --loan-hub-accent-muted: var(--color-accent-muted, var(--color-primary-muted));
}

.loan-hub--debts {
  --loan-hub-accent: var(--color-loan);
}

.loan-hub__main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.loan-hub__copy {
  min-width: 0;
  flex: 1;
}

.loan-hub__kicker {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0 0 var(--space-1);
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
  margin: var(--space-2) 0 0;
  font-size: var(--font-size-amount-tile);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--loan-hub-accent);
  line-height: var(--line-height-tight);
}

.loan-hub__ring {
  position: relative;
  width: 4.75rem;
  flex-shrink: 0;
  aspect-ratio: 1;
  filter: drop-shadow(0 4px 10px color-mix(in srgb, var(--loan-hub-accent) 22%, transparent));
}

.loan-hub__stats {
  position: relative;
  z-index: 1;
  list-style: none;
  margin: 0;
  padding: var(--space-2);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-1);
  border: 1px solid color-mix(in srgb, var(--loan-hub-accent) 10%, var(--color-border-subtle));
  border-radius: calc(var(--layout-card-radius) - 6px);
  background: color-mix(in srgb, var(--color-bg-inset) 72%, var(--color-bg-elevated));
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 35%, transparent);
}

.loan-hub__stats--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.loan-hub__stat {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  padding: var(--space-2) var(--space-2);
  border-radius: var(--radius-md, 10px);
  background: color-mix(in srgb, var(--color-bg-elevated) 78%, transparent);
  border: none;
}

.loan-hub__stat:not(:last-child) {
  box-shadow: none;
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

@media (min-width: 640px) {
  .loan-hub {
    padding: calc(var(--layout-card-padding) + 2px) var(--layout-card-padding);
  }

  .loan-hub__value {
    font-size: var(--font-size-amount-card);
  }

  .loan-hub__ring {
    width: 5.5rem;
  }

  .loan-hub__ring :deep(.orka-doughnut__value) {
    font-size: var(--font-size-body);
  }

  .loan-hub__stat-value {
    font-size: var(--font-size-body);
  }
}

@media (prefers-reduced-motion: reduce) {
  .loan-hub {
    animation: none;
    transition: none;
  }

  .loan-hub:active,
  .loan-hub:hover {
    transform: none;
  }
}
</style>
