<template>
  <span class="app-chip" :class="[`app-chip--${variant}`]">
    <ion-icon v-if="icon" :icon="icon" class="app-chip__icon" aria-hidden="true" />
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'

defineProps({
  label: { type: String, default: '' },
  icon: { type: [String, Object], default: null },
  variant: {
    type: String,
    default: 'default',
    validator: (v) =>
      [
        'default',
        'property',
        'account',
        'location',
        'credit',
        'neutral',
        'recurring',
        'inactive',
        'rate',
        'must',
        'need',
        'want',
        'category',
      ].includes(v),
  },
})
</script>

<style scoped>
.app-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--font-family-ui);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.02em;
  padding: 3px 10px 3px 8px;
  border-radius: var(--radius-full);
  line-height: 1.3;
  border: 1px solid transparent;
  max-width: 100%;
}

.app-chip__icon {
  font-size: var(--font-size-sm);
  flex-shrink: 0;
  opacity: 0.9;
}

.app-chip--default {
  color: var(--color-tag-neutral);
  background: var(--color-tag-neutral-bg);
  border-color: var(--color-border);
}

.app-chip--property {
  color: var(--color-tag-property);
  background: var(--color-tag-property-bg);
}

.app-chip--account {
  color: var(--color-tag-account);
  background: var(--color-tag-account-bg);
}

.app-chip--location {
  color: var(--color-tag-location);
  background: var(--color-tag-location-bg);
}

.app-chip--credit {
  color: var(--color-tag-credit);
  background: var(--color-tag-credit-bg);
}

.app-chip--neutral,
.app-chip--category {
  color: var(--color-tag-neutral);
  background: var(--color-tag-neutral-bg);
}

.app-chip--recurring {
  color: var(--color-tag-recurring);
  background: var(--color-tag-recurring-bg);
}

.app-chip--inactive {
  color: var(--color-text-muted);
  background: var(--color-bg-muted);
  border-color: var(--color-border);
}

.app-chip--rate {
  color: var(--color-warning);
  background: var(--color-tag-credit-bg);
}

.app-chip--must {
  color: var(--color-expense);
  background: var(--color-expense-muted);
}

.app-chip--need {
  color: var(--color-loan);
  background: var(--color-loan-muted);
}

.app-chip--want {
  color: var(--color-tag-location);
  background: var(--color-tag-location-bg);
}
</style>
