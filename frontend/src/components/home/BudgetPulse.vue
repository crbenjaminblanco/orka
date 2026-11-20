<template>
  <div class="budget-pulse-wrap">
    <div
      class="budget-pulse"
      :class="`budget-pulse--${status}`"
      role="button"
      tabindex="0"
      :aria-label="ariaLabel"
      @click="openDetail"
      @keydown.enter.prevent="openDetail"
      @keydown.space.prevent="openDetail"
    >
      <header class="budget-pulse__head">
        <div class="budget-pulse__titles">
          <p class="budget-pulse__kicker">{{ kicker }}</p>
          <p v-if="propertyLabel && isInvestment" class="budget-pulse__label">
            {{ propertyLabel }}
          </p>
        </div>
        <span class="budget-pulse__badge">{{ statusLabel }}</span>
      </header>

      <p
        class="budget-pulse__net font-mono-amount"
        :class="net >= 0 ? 'budget-pulse__net--up' : 'budget-pulse__net--down'"
      >
        <span class="budget-pulse__net-sign" aria-hidden="true">{{ netSign }}</span>{{ formatAmountCompact(Math.abs(net), currency) }}
        <span class="budget-pulse__net-hint">{{ netDirection }}</span>
      </p>

      <div
        v-if="!isInvestment"
        class="budget-pulse__rate"
        role="img"
        :aria-label="rateAria"
      >
        <div class="budget-pulse__rate-track">
          <div
            class="budget-pulse__rate-fill"
            :style="{ width: `${rateFillPct}%` }"
          />
          <div
            class="budget-pulse__rate-target"
            :style="{ left: `${targetSavingsRate}%` }"
            :title="t('home.budget.targetMark', { pct: targetSavingsRate })"
          />
        </div>
        <div class="budget-pulse__rate-meta">
          <span class="budget-pulse__rate-value font-mono-amount">
            {{ savingsRateLabel }}
          </span>
          <span class="budget-pulse__rate-caption">
            {{ t('home.budget.targetHint', { pct: targetSavingsRate }) }}
          </span>
        </div>
      </div>

      <p v-else class="budget-pulse__cash-caption">
        {{ t('home.budget.investment.cashCaption') }}
      </p>

      <p class="budget-pulse__coach">{{ coachCopy }}</p>
      <p v-if="!isInvestment && showMixHint && allocation.length" class="budget-pulse__mix-hint">
        {{ t('home.budget.mixHint') }}
      </p>

      <div v-if="!isInvestment && allocation.length" class="budget-pulse__mix">
        <div class="budget-pulse__mix-ring" @click.stop>
          <OrkaDoughnut
            :segments="mixSegments"
            :aria-label="mixAria"
            :currency="currency"
            cutout="68%"
          />
        </div>
        <ul class="budget-pulse__legend">
          <li
            v-for="slice in allocation"
            :key="`l-${slice.key}`"
            class="budget-pulse__legend-item"
          >
            <span
              class="budget-pulse__dot"
              :class="`budget-pulse__dot--${slice.key}`"
              aria-hidden="true"
            />
            <span class="budget-pulse__legend-name">{{ sliceLabel(slice.key) }}</span>
            <span class="budget-pulse__legend-pct font-mono-amount">
              {{ formatPct(slice.pct) }}
            </span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatAmountCompact } from '@/utils/format'
import OrkaDoughnut from '@/components/charts/OrkaDoughnut.vue'
import { useChartPalette, toneColor } from '@/composables/useChartPalette'

const MIX_TONE = {
  must: 'must',
  need: 'utilities',
  want: 'want',
  debt: 'loan',
  ella: 'family',
  property: 'property',
  other: 'other',
}

const props = defineProps({
  net: { type: Number, default: 0 },
  income: { type: Number, default: 0 },
  expense: { type: Number, default: 0 },
  savingsRate: { type: Number, default: 0 },
  targetSavingsRate: { type: Number, default: 20 },
  allocation: { type: Array, default: () => [] },
  status: {
    type: String,
    default: 'empty',
    validator: (v) => ['empty', 'deficit', 'healthy', 'thin', 'flat'].includes(v),
  },
  currency: { type: String, default: 'CRC' },
  /** lifestyle = personal budget; investment = rental cash flow */
  mode: {
    type: String,
    default: 'lifestyle',
    validator: (v) => ['lifestyle', 'investment'].includes(v),
  },
  propertyLabel: { type: String, default: '' },
  showMixHint: { type: Boolean, default: true },
})

const emit = defineEmits(['detail'])

const { t } = useI18n()
const palette = useChartPalette()

const isInvestment = computed(() => props.mode === 'investment')

function openDetail() {
  emit('detail')
}

function formatPct(value) {
  const n = Number(value) || 0
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`
}

function sliceLabel(key) {
  return t(`home.budget.alloc.${key}`)
}

const mixSegments = computed(() =>
  props.allocation.map((slice) => ({
    label: sliceLabel(slice.key),
    value: slice.value,
    color: toneColor(MIX_TONE[slice.key] || slice.key, palette.value),
  })),
)

const kicker = computed(() =>
  isInvestment.value ? t('home.budget.investment.kicker') : t('home.budget.kicker'),
)

const netSign = computed(() => {
  if (props.status === 'empty') return ''
  return props.net >= 0 ? '+' : '−'
})

const netDirection = computed(() => {
  if (props.status === 'empty') return ''
  return props.net >= 0 ? t('home.inFavor') : t('home.against')
})

const statusLabel = computed(() => {
  if (isInvestment.value) {
    return t(`home.budget.investment.status.${props.status}`)
  }
  return t(`home.budget.status.${props.status}`)
})

const savingsRateLabel = computed(() => {
  if (props.status === 'deficit') return t('home.budget.noSavings')
  return formatPct(props.savingsRate)
})

const rateFillPct = computed(() => {
  if (props.status === 'deficit' || props.status === 'empty') return 0
  return Math.min(100, Math.max(0, props.savingsRate))
})

const coachCopy = computed(() => {
  if (isInvestment.value) {
    return t(`home.budget.investment.coach.${props.status}`)
  }
  return t(`home.budget.coach.${props.status}`)
})

const ariaLabel = computed(() =>
  t(isInvestment.value ? 'home.budget.investment.aria' : 'home.budget.aria', {
    net: formatAmountCompact(Math.abs(props.net), props.currency),
    direction: props.net >= 0 ? t('home.inFavor') : t('home.against'),
    rate: savingsRateLabel.value,
    name: props.propertyLabel || t('home.budget.investment.fallbackName'),
  }),
)

const rateAria = computed(() =>
  t('home.budget.rateAria', {
    rate: savingsRateLabel.value,
    target: props.targetSavingsRate,
  }),
)

const mixAria = computed(() =>
  props.allocation
    .map((slice) => `${sliceLabel(slice.key)} ${formatPct(slice.pct)}`)
    .join(', '),
)
</script>

<style scoped>
.budget-pulse-wrap {
  width: 100%;
}

.budget-pulse {
  --budget-accent: var(--color-primary);

  appearance: none;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: block;
  width: 100%;
  margin: 0;
  padding: var(--layout-card-padding);
  border-radius: var(--layout-card-radius);
  border: 1px solid color-mix(in srgb, var(--budget-accent) 16%, var(--color-border-subtle));
  text-align: start;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background:
    radial-gradient(
      ellipse 85% 70% at 100% -10%,
      color-mix(in srgb, var(--budget-accent) 16%, transparent),
      transparent 58%
    ),
    linear-gradient(
      165deg,
      color-mix(in srgb, var(--color-primary-muted) 55%, var(--color-bg-elevated)) 0%,
      var(--color-bg-elevated) 48%
    );
  box-shadow:
    0 10px 26px color-mix(in srgb, var(--budget-accent) 9%, transparent),
    var(--shadow-sm);
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.budget-pulse::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 55%, transparent);
  opacity: 0.55;
}

.budget-pulse:active {
  transform: scale(0.985);
}

@media (hover: hover) and (pointer: fine) {
  .budget-pulse:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--budget-accent) 28%, var(--color-border));
    box-shadow:
      0 16px 32px color-mix(in srgb, var(--budget-accent) 12%, transparent),
      var(--shadow-md);
  }
}

.budget-pulse--healthy {
  --budget-accent: var(--color-income);
}

.budget-pulse--deficit {
  --budget-accent: var(--color-expense);
}

.budget-pulse--thin {
  --budget-accent: var(--color-warning);
}

.budget-pulse__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-1);
}

.budget-pulse__kicker {
  margin: 0 0 var(--space-1);
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--budget-accent);
}

.budget-pulse__label {
  margin: 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-secondary);
}

.budget-pulse__badge {
  flex-shrink: 0;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--budget-accent);
  background: color-mix(in srgb, var(--budget-accent) 14%, var(--color-bg-elevated));
  border: 1px solid color-mix(in srgb, var(--budget-accent) 22%, transparent);
  box-shadow: 0 1px 0 color-mix(in srgb, #ffffff 40%, transparent);
}

.budget-pulse__net {
  margin: 0;
  font-size: var(--font-size-amount-card);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
}

.budget-pulse__net--up {
  color: var(--color-income);
}

.budget-pulse__net--down {
  color: var(--color-expense);
}

.budget-pulse__net-sign {
  margin-inline-end: 0.05em;
}

.budget-pulse__net-hint {
  margin-inline-start: var(--space-2);
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  text-transform: lowercase;
}

.budget-pulse__cash-caption {
  margin: var(--space-3) 0 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
  line-height: var(--line-height-normal);
}

.budget-pulse__rate {
  margin-top: var(--space-3);
  margin-bottom: 0;
}

.budget-pulse__rate-track {
  position: relative;
  height: 10px;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-bg-inset) 88%, var(--budget-accent));
  border: 1px solid color-mix(in srgb, var(--budget-accent) 12%, var(--color-border-subtle));
  box-shadow: inset 0 1px 2px color-mix(in srgb, var(--color-text) 6%, transparent);
  overflow: hidden;
}

.budget-pulse__rate-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--budget-accent) 78%, var(--color-primary)),
    var(--budget-accent)
  );
  box-shadow: 0 0 12px color-mix(in srgb, var(--budget-accent) 28%, transparent);
  transition: width var(--duration-normal) var(--ease-out);
}

.budget-pulse--deficit .budget-pulse__rate-track {
  background: color-mix(in srgb, var(--color-expense) 18%, var(--color-bg-inset));
}

.budget-pulse--deficit .budget-pulse__rate-fill {
  width: 100% !important;
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--color-expense) 35%, transparent),
    color-mix(in srgb, var(--color-expense) 35%, transparent) 4px,
    color-mix(in srgb, var(--color-expense) 12%, transparent) 4px,
    color-mix(in srgb, var(--color-expense) 12%, transparent) 8px
  );
}

.budget-pulse__rate-target {
  position: absolute;
  top: -3px;
  bottom: -3px;
  width: 2px;
  margin-left: -1px;
  border-radius: 1px;
  background: var(--color-text);
  opacity: 0.55;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-bg-elevated) 70%, transparent);
  pointer-events: none;
}

.budget-pulse__mix {
  display: none;
  margin-top: var(--space-3);
  margin-bottom: 0;
}

.budget-pulse__mix-ring {
  width: 7.5rem;
  flex-shrink: 0;
  aspect-ratio: 1;
}

.budget-pulse__mix-hint {
  margin: var(--space-2) 0 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
  line-height: var(--line-height-normal);
}

.budget-pulse__legend {
  display: none;
  list-style: none;
  margin: var(--space-3) 0 0;
  padding: 0;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
}

.budget-pulse__rate-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  margin-top: var(--space-2);
}

.budget-pulse__rate-value {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.budget-pulse__rate-caption {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
}

.budget-pulse__coach {
  margin: var(--space-3) 0 0;
  font-size: var(--font-size-sm);
  line-height: var(--line-height-snug);
  color: var(--color-text-secondary);
  max-width: 40rem;
}

@media (min-width: 640px) {
  .budget-pulse {
    padding: calc(var(--layout-card-padding) + 2px) var(--layout-card-padding);
  }

  .budget-pulse__rate-track {
    height: 12px;
  }
}

/* Allocation mix only with desktop shell — keep app widths lean */
@media (min-width: 1024px) {
  .budget-pulse__mix {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  .budget-pulse__legend {
    display: flex;
    margin: 0;
    flex: 1;
    min-width: 0;
  }
}

.budget-pulse__legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.budget-pulse__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.budget-pulse__dot--must {
  background: var(--color-expense);
}

.budget-pulse__dot--need {
  background: var(--color-warning);
}

.budget-pulse__dot--want {
  background: var(--color-accent);
}

.budget-pulse__dot--debt {
  background: var(--color-loan);
}

.budget-pulse__dot--property {
  background: color-mix(in srgb, var(--color-loan) 45%, var(--color-primary));
}

.budget-pulse__dot--ella {
  background: var(--color-tag-account);
}

.budget-pulse__dot--other {
  background: var(--color-text-muted);
}

.budget-pulse__legend-name {
  font-size: var(--font-size-meta);
  color: var(--color-text-secondary);
}

.budget-pulse__legend-pct {
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

@media (prefers-reduced-motion: reduce) {
  .budget-pulse,
  .budget-pulse__rate-fill {
    animation: none;
    transition: none;
  }

  .budget-pulse:active,
  .budget-pulse:hover {
    transform: none;
  }
}
</style>
