<template>
  <button
    type="button"
    class="inv-teaser"
    :class="[
      net >= 0 ? 'inv-teaser--up' : 'inv-teaser--down',
      kind === 'family' ? 'inv-teaser--family' : '',
    ]"
    :aria-label="ariaLabel"
    @click="$emit('open')"
  >
    <span class="inv-teaser__copy">
      <span class="inv-teaser__kicker">{{ kickerText }}</span>
      <span class="inv-teaser__name">{{ label }}</span>
    </span>
    <span class="inv-teaser__aside">
      <span
        class="inv-teaser__net font-mono-amount"
        :class="net >= 0 ? 'inv-teaser__net--up' : 'inv-teaser__net--down'"
      >
        {{ netPrefix }}{{ formatAmountCompact(Math.abs(net), currency) }}
      </span>
      <span class="inv-teaser__cta" aria-hidden="true">{{ ctaText }}</span>
    </span>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatAmountCompact } from '@/utils/format'

const props = defineProps({
  label: { type: String, default: '' },
  net: { type: Number, default: 0 },
  currency: { type: String, default: 'CRC' },
  kicker: { type: String, default: '' },
  cta: { type: String, default: '' },
  /** investment = rental card · family = daughter / support group */
  kind: {
    type: String,
    default: 'investment',
    validator: (v) => ['investment', 'family'].includes(v),
  },
})

defineEmits(['open'])

const { t } = useI18n()

const isFamily = computed(() => props.kind === 'family')
const kickerText = computed(
  () =>
    props.kicker ||
    t(isFamily.value ? 'home.budget.familyTeaser.kicker' : 'home.budget.investmentTeaser.kicker'),
)
const ctaText = computed(
  () =>
    props.cta ||
    t(isFamily.value ? 'home.budget.familyTeaser.cta' : 'home.budget.investmentTeaser.cta'),
)
const netPrefix = computed(() => (props.net >= 0 ? '+' : '−'))

const ariaLabel = computed(() =>
  t(
    isFamily.value ? 'home.budget.familyTeaser.aria' : 'home.budget.investmentTeaser.aria',
    {
      name: props.label,
      net: formatAmountCompact(Math.abs(props.net), props.currency),
      direction: props.net >= 0 ? t('home.inFavor') : t('home.against'),
    },
  ),
)
</script>

<style scoped>
.inv-teaser {
  --teaser-accent: var(--color-accent);

  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  box-sizing: border-box;
  min-height: var(--layout-touch-target);
  padding: var(--space-3) var(--layout-card-padding);
  border-radius: var(--layout-card-radius);
  border: 1px solid color-mix(in srgb, var(--teaser-accent) 20%, var(--color-border-subtle));
  background:
    radial-gradient(
      ellipse 70% 120% at 100% 50%,
      color-mix(in srgb, var(--teaser-accent) 12%, transparent),
      transparent 60%
    ),
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--teaser-accent) 8%, var(--color-bg-elevated)),
      var(--color-bg-elevated)
    );
  box-shadow: var(--shadow-sm);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.inv-teaser--down {
  --teaser-accent: var(--color-expense);
}

.inv-teaser--up {
  --teaser-accent: var(--color-accent);
}

.inv-teaser--family {
  --teaser-accent: var(--color-tag-account);
}

.inv-teaser:active {
  transform: scale(0.985);
}

@media (hover: hover) and (pointer: fine) {
  .inv-teaser:hover {
    transform: translateY(-1px);
    border-color: color-mix(in srgb, var(--teaser-accent) 32%, var(--color-border));
    box-shadow:
      0 10px 22px color-mix(in srgb, var(--teaser-accent) 12%, transparent),
      var(--shadow-md);
  }
}

.inv-teaser:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

.inv-teaser__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.inv-teaser__kicker {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--teaser-accent);
}

.inv-teaser__name {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.inv-teaser__aside {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
}

.inv-teaser__net {
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.inv-teaser__net--up {
  color: var(--color-income);
}

.inv-teaser__net--down {
  color: var(--color-expense);
}

.inv-teaser__cta {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .inv-teaser {
    transition: none;
  }

  .inv-teaser:active,
  .inv-teaser:hover {
    transform: none;
  }
}
</style>
