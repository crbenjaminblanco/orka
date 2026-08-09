<template>
  <article class="summary-card" :class="[`summary-card--${variant}`]">
    <div class="summary-card__body">
      <div class="summary-card__icon-wrap">
        <ion-icon :icon="icon" class="summary-card__icon" />
      </div>
      <div class="summary-card__text">
        <h3 class="summary-card__title">{{ title }}</h3>
        <p class="summary-card__subtitle">{{ subtitle }}</p>
      </div>
    </div>
  </article>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  icon: { type: Object, required: true },
  variant: {
    type: String,
    default: 'neutral',
    validator: (v) => ['expense', 'income', 'loan', 'neutral'].includes(v),
  },
})
</script>

<style scoped>
.summary-card {
  position: relative;
  height: 100%;
  min-height: calc(var(--layout-icon-size) + var(--layout-card-padding) * 2);
  background: var(--color-bg-elevated);
  border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
  border-radius: 18px;
  box-shadow:
    0 8px 22px color-mix(in srgb, var(--color-primary) 6%, transparent),
    var(--shadow-sm);
  overflow: hidden;
  isolation: isolate;
  transition:
    transform var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.summary-card::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: var(--color-primary);
}

.summary-card--expense::before { background: var(--color-expense); }
.summary-card--income::before { background: var(--color-income); }
.summary-card--loan::before { background: var(--color-loan); }

@media (hover: hover) and (pointer: fine) {
  .summary-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
    border-color: color-mix(in srgb, var(--color-primary) 22%, var(--color-border));
  }
}

.summary-card__body {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 100%;
  padding: var(--layout-card-padding) var(--layout-card-padding) var(--layout-card-padding) 18px;
  box-sizing: border-box;
}

.summary-card__icon-wrap {
  width: var(--layout-icon-size);
  height: var(--layout-icon-size);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--color-primary-muted);
}

.summary-card--expense .summary-card__icon-wrap { background: var(--color-expense-muted); }
.summary-card--income .summary-card__icon-wrap { background: var(--color-income-muted); }
.summary-card--loan .summary-card__icon-wrap { background: var(--color-loan-muted); }

.summary-card__icon {
  font-size: var(--font-size-lg);
  color: var(--color-primary);
}

.summary-card--expense .summary-card__icon { color: var(--color-expense); }
.summary-card--income .summary-card__icon { color: var(--color-income); }
.summary-card--loan .summary-card__icon { color: var(--color-loan); }

.summary-card__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin: 0;
  letter-spacing: var(--letter-spacing-tight);
}

.summary-card__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 4px 0 0;
}
</style>
