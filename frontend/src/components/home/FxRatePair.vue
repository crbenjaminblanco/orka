<template>
  <section
    v-if="show"
    class="fx-rate"
    :aria-label="t('home.fxTitle')"
  >
    <div class="fx-rate__badge">
      <span class="fx-rate__live" aria-hidden="true" />
      <span class="fx-rate__pair">USD</span>
      <ion-icon class="fx-rate__arrow" :icon="swapHorizontalOutline" aria-hidden="true" />
      <span class="fx-rate__pair">CRC</span>
    </div>

    <div class="fx-rate__quotes" role="list">
      <article class="fx-rate__quote fx-rate__quote--compra" role="listitem">
        <span class="fx-rate__quote-label">{{ t('home.fxCompra') }}</span>
        <span class="fx-rate__quote-value font-mono-amount">
          {{ formatAmount(compra, 'CRC') }}
        </span>
      </article>

      <span class="fx-rate__sep" aria-hidden="true" />

      <article class="fx-rate__quote fx-rate__quote--venta" role="listitem">
        <span class="fx-rate__quote-label">{{ t('home.fxVenta') }}</span>
        <span class="fx-rate__quote-value font-mono-amount">
          {{ formatAmount(venta, 'CRC') }}
        </span>
      </article>
    </div>

    <time v-if="fecha" class="fx-rate__date" :datetime="fecha">
      {{ fecha }}
    </time>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IonIcon } from '@ionic/vue'
import { swapHorizontalOutline } from 'ionicons/icons'
import { formatAmount } from '@/utils/format'
import { useFxRate } from '@/composables/useFxRate'

const { t } = useI18n()
const { rate, compra, venta } = useFxRate()

const show = computed(() => compra.value != null && venta.value != null)
const fecha = computed(() => rate.value?.fecha || '')
</script>

<style scoped>
.fx-rate {
  --fx-glow-income: color-mix(in srgb, var(--color-income) 14%, transparent);
  --fx-glow-expense: color-mix(in srgb, var(--color-expense) 12%, transparent);

  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  width: 100%;
  box-sizing: border-box;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--color-border) 65%, transparent);
  background:
    radial-gradient(120% 140% at 0% 50%, var(--fx-glow-income), transparent 48%),
    radial-gradient(120% 140% at 100% 50%, var(--fx-glow-expense), transparent 48%),
    color-mix(in srgb, var(--color-bg-elevated) 92%, var(--color-primary-muted));
  box-shadow:
    var(--shadow-sm),
    inset 0 1px 0 color-mix(in srgb, var(--color-bg-elevated) 70%, transparent);
  backdrop-filter: blur(14px) saturate(1.25);
  -webkit-backdrop-filter: blur(14px) saturate(1.25);
  animation: fx-rise var(--duration-normal) var(--ease-out);
}

.fx-rate__badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  min-height: 24px;
  padding: 0 7px 0 6px;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--color-bg-elevated) 88%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-primary) 12%, var(--color-border));
}

.fx-rate__live {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-accent) 45%, transparent);
  animation: fx-pulse 2.2s var(--ease-out) infinite;
}

.fx-rate__pair {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-primary);
}

.fx-rate__arrow {
  font-size: var(--font-size-meta);
  color: var(--color-text-muted);
  opacity: 0.65;
}

.fx-rate__quotes {
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.fx-rate__quote {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  min-width: 0;
}

.fx-rate__quote-label {
  font-size: var(--font-size-kicker);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.fx-rate__quote-value {
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: 1.1;
  white-space: nowrap;
}

.fx-rate__quote--compra .fx-rate__quote-value {
  color: var(--color-income);
}

.fx-rate__quote--venta .fx-rate__quote-value {
  color: var(--color-expense);
}

.fx-rate__sep {
  width: 1px;
  height: 0.9rem;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--color-border) 75%, transparent);
}

.fx-rate__date {
  margin-inline-start: auto;
  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-muted);
  white-space: nowrap;
}

@media (min-width: 640px) {
  .fx-rate {
    flex-wrap: nowrap;
    padding: 8px 12px;
  }

  .fx-rate__quote-value {
    font-size: var(--font-size-body);
  }
}

@keyframes fx-rise {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fx-pulse {
  0% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-accent) 40%, transparent);
  }
  70% {
    box-shadow: 0 0 0 6px transparent;
  }
  100% {
    box-shadow: 0 0 0 0 transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fx-rate,
  .fx-rate__live {
    animation: none;
  }
}
</style>
