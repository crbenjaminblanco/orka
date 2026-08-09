<template>
  <button
    type="button"
    class="budget-pulse"
    :class="`budget-pulse--${status}`"
    :aria-label="ariaLabel"
    @click="goAnalytics"
  >
    <div class="budget-pulse__glow" aria-hidden="true" />

    <header class="budget-pulse__head">
      <div class="budget-pulse__titles">
        <p class="budget-pulse__kicker">{{ t('home.budget.kicker') }}</p>
        <p class="budget-pulse__label">{{ t('home.budget.netLabel') }}</p>
      </div>
      <span class="budget-pulse__badge">{{ statusLabel }}</span>
    </header>

    <p
      class="budget-pulse__net font-mono-amount"
      :class="net >= 0 ? 'budget-pulse__net--up' : 'budget-pulse__net--down'"
    >
      {{ formatAmount(Math.abs(net), currency) }}
    </p>
    <p class="budget-pulse__net-hint">
      {{ net >= 0 ? t('home.inFavor') : t('home.against') }}
    </p>

    <div class="budget-pulse__rate" role="img" :aria-label="rateAria">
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
          {{ t('home.budget.savingsRate') }}
          ·
          {{ t('home.budget.targetHint', { pct: targetSavingsRate }) }}
        </span>
      </div>
    </div>

    <div v-if="allocation.length" class="budget-pulse__mix">
      <p class="budget-pulse__mix-label">{{ t('home.budget.mixLabel') }}</p>
      <div class="budget-pulse__bar" role="img" :aria-label="mixAria">
        <span
          v-for="slice in allocation"
          :key="slice.key"
          class="budget-pulse__slice"
          :class="`budget-pulse__slice--${slice.key}`"
          :style="{ flexGrow: Math.max(slice.pct, 0.5) }"
          :title="sliceTitle(slice)"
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

    <p class="budget-pulse__coach">{{ coachCopy }}</p>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { formatAmount } from '@/utils/format'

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
})

const { t } = useI18n()
const router = useRouter()

function goAnalytics() {
  router.push('/tabs/analytics')
}

function formatPct(value) {
  const n = Number(value) || 0
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`
}

function sliceLabel(key) {
  return t(`home.budget.alloc.${key}`)
}

function sliceTitle(slice) {
  return `${sliceLabel(slice.key)}: ${formatPct(slice.pct)}`
}

const statusLabel = computed(() => t(`home.budget.status.${props.status}`))

const savingsRateLabel = computed(() => {
  if (props.status === 'deficit') return t('home.budget.noSavings')
  return formatPct(props.savingsRate)
})

const rateFillPct = computed(() => {
  if (props.status === 'deficit' || props.status === 'empty') return 0
  return Math.min(100, Math.max(0, props.savingsRate))
})

const coachCopy = computed(() => t(`home.budget.coach.${props.status}`))

const ariaLabel = computed(() =>
  t('home.budget.aria', {
    net: formatAmount(Math.abs(props.net), props.currency),
    direction: props.net >= 0 ? t('home.inFavor') : t('home.against'),
    rate: savingsRateLabel.value,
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
.budget-pulse {
  --budget-accent: var(--color-primary);

  appearance: none;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: block;
  width: 100%;
  margin: 0;
  padding: 16px 16px 14px;
  border-radius: var(--radius-xl, 28px);
  border: 1px solid color-mix(in srgb, var(--budget-accent) 18%, var(--color-border));
  text-align: start;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--budget-accent) 14%, var(--color-bg-elevated)),
      var(--color-bg-elevated) 42%,
      color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))
    );
  box-shadow:
    var(--shadow-sm),
    inset 0 1px 0 color-mix(in srgb, var(--color-bg-elevated) 70%, transparent);
  backdrop-filter: blur(14px) saturate(1.15);
  -webkit-backdrop-filter: blur(14px) saturate(1.15);
  animation: budget-pulse-rise var(--duration-normal) var(--ease-out);
  transition: transform var(--duration-fast) var(--ease-out);
}

.budget-pulse:active {
  transform: scale(0.985);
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

.budget-pulse__glow {
  position: absolute;
  inset: -40% -20% auto auto;
  width: min(60%, 14rem);
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--budget-accent) 28%, transparent),
    transparent 70%
  );
  pointer-events: none;
  z-index: 0;
}

.budget-pulse__head,
.budget-pulse__net,
.budget-pulse__net-hint,
.budget-pulse__rate,
.budget-pulse__mix,
.budget-pulse__coach {
  position: relative;
  z-index: 1;
}

.budget-pulse__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}

.budget-pulse__kicker {
  margin: 0 0 2px;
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
  padding: 4px 10px;
  border-radius: var(--radius-full, 999px);
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--budget-accent);
  background: color-mix(in srgb, var(--budget-accent) 14%, var(--color-bg-elevated));
  border: 1px solid color-mix(in srgb, var(--budget-accent) 22%, transparent);
}

.budget-pulse__net {
  margin: 0;
  font-size: var(--font-size-amount-tile);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.05;
}

.budget-pulse__net--up {
  color: var(--color-income);
}

.budget-pulse__net--down {
  color: var(--color-expense);
}

.budget-pulse__net-hint {
  margin: 2px 0 14px;
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
  text-transform: lowercase;
}

.budget-pulse__rate {
  margin-bottom: 14px;
}

.budget-pulse__rate-track {
  position: relative;
  height: 8px;
  border-radius: var(--radius-full, 999px);
  background: color-mix(in srgb, var(--color-bg-inset) 80%, transparent);
  overflow: hidden;
}

.budget-pulse__rate-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--budget-accent) 75%, transparent),
    var(--budget-accent)
  );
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
  top: -2px;
  bottom: -2px;
  width: 2px;
  margin-left: -1px;
  border-radius: 1px;
  background: var(--color-text);
  opacity: 0.45;
  pointer-events: none;
}

.budget-pulse__rate-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  margin-top: 8px;
}

.budget-pulse__rate-value {
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.budget-pulse__rate-caption {
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
}

.budget-pulse__mix {
  margin-bottom: 12px;
}

.budget-pulse__mix-label {
  margin: 0 0 8px;
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.budget-pulse__bar {
  display: flex;
  gap: 2px;
  height: 10px;
  border-radius: var(--radius-full, 999px);
  overflow: hidden;
  background: color-mix(in srgb, var(--color-bg-inset) 70%, transparent);
}

.budget-pulse__slice {
  min-width: 4px;
  height: 100%;
  border-radius: 2px;
}

.budget-pulse__slice--must,
.budget-pulse__dot--must {
  background: var(--color-expense);
}

.budget-pulse__slice--need,
.budget-pulse__dot--need {
  background: var(--color-warning);
}

.budget-pulse__slice--want,
.budget-pulse__dot--want {
  background: var(--color-accent);
}

.budget-pulse__slice--debt,
.budget-pulse__dot--debt {
  background: var(--color-loan);
}

.budget-pulse__slice--other,
.budget-pulse__dot--other {
  background: var(--color-text-muted);
}

.budget-pulse__legend {
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.budget-pulse__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.budget-pulse__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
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

.budget-pulse__coach {
  margin: 0;
  font-size: var(--font-size-meta);
  line-height: var(--line-height-snug);
  color: var(--color-text-secondary);
}

@keyframes budget-pulse-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (min-width: 640px) {
  .budget-pulse {
    padding: 18px 20px 16px;
  }

  .budget-pulse__net {
    font-size: var(--font-size-xl);
  }
}

@media (prefers-reduced-motion: reduce) {
  .budget-pulse,
  .budget-pulse__rate-fill {
    animation: none;
    transition: none;
  }
}
</style>
