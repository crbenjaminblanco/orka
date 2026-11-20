<template>
  <div v-if="hasProgress" class="loan-progress" :class="[`loan-progress--${variant}`]">
    <div
      v-if="showMeta"
      class="loan-progress__meta"
      :class="{ 'loan-progress__meta--end': !label }"
    >
      <span v-if="label" class="loan-progress__label">{{ label }}</span>
      <span class="loan-progress__count font-mono-amount">
        {{ currentLabel }}
        <span v-if="showPercent" class="loan-progress__pct">{{ percentRounded }}%</span>
      </span>
    </div>
    <div
      class="loan-progress__track"
      role="progressbar"
      :aria-valuenow="percentRounded"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="ariaLabel"
    >
      <div class="loan-progress__fill" :style="{ width: `${percent}%` }" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  current: { type: Number, default: null },
  total: { type: Number, default: null },
  label: { type: String, default: '' },
  showPercent: { type: Boolean, default: true },
  variant: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'hero', 'compact'].includes(v),
  },
})

const hasProgress = computed(
  () =>
    props.current != null &&
    props.total != null &&
    Number.isFinite(Number(props.current)) &&
    Number.isFinite(Number(props.total)) &&
    Number(props.total) > 0,
)

const currentSafe = computed(() => Math.max(0, Number(props.current) || 0))
const totalSafe = computed(() => Math.max(1, Number(props.total) || 1))

const percent = computed(() => {
  if (!hasProgress.value) return 0
  return Math.min(100, Math.max(0, (currentSafe.value / totalSafe.value) * 100))
})

const percentRounded = computed(() => Math.round(percent.value))

const currentLabel = computed(() => `${currentSafe.value} / ${totalSafe.value}`)

const showMeta = computed(() => {
  if (props.variant !== 'compact') return true
  return Boolean(props.label) || props.showPercent
})

const ariaLabel = computed(
  () => `${props.label || 'Progress'}: ${currentLabel.value} (${percentRounded.value}%)`,
)
</script>

<style scoped>
.loan-progress {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.loan-progress--hero {
  gap: 10px;
  margin-inline: auto;
  max-width: 22rem;
  padding-top: 16px;
  border-top: 1px solid var(--color-border-subtle);
  text-align: center;
}

.loan-progress--hero .loan-progress__meta {
  justify-content: center;
}

.loan-progress--hero .loan-progress__track {
  height: 12px;
}

.loan-progress--compact {
  gap: 4px;
}

.loan-progress--compact .loan-progress__meta {
  gap: 8px;
}

.loan-progress--compact .loan-progress__label {
  font-size: var(--font-size-xs);
}

.loan-progress--compact .loan-progress__count {
  font-size: var(--font-size-xs);
}

.loan-progress--compact .loan-progress__track {
  height: 4px;
  border-color: transparent;
  background: var(--color-bg-inset);
}

.loan-progress--compact .loan-progress__fill {
  background: var(--color-loan);
}

.loan-progress__meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
}

.loan-progress__meta--end {
  justify-content: flex-end;
}

.loan-progress__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  min-width: 0;
}

.loan-progress__count {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  flex-shrink: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.loan-progress__pct {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

.loan-progress__track {
  height: 10px;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-primary) 12%, var(--color-bg-muted));
  border: 1px solid color-mix(in srgb, var(--color-primary) 14%, var(--color-border));
  overflow: hidden;
}

.loan-progress--hero .loan-progress__track {
  height: 12px;
}

.loan-progress__fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    var(--color-primary),
    color-mix(in srgb, var(--color-accent, var(--color-primary)) 70%, var(--color-primary))
  );
  min-width: 0;
  transition: width var(--duration-normal) var(--ease-out);
}

@media (prefers-reduced-motion: reduce) {
  .loan-progress__fill {
    transition: none;
  }
}
</style>
