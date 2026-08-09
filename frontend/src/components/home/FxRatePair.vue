<template>
  <section
    v-if="show"
    class="fx-rate-pair"
    :class="{ 'fx-rate-pair--compact': compact }"
    :aria-label="t('home.fxTitle')"
  >
    <span class="fx-rate-pair__label">{{ t('home.fxTitle') }}</span>
    <div class="fx-rate-pair__grid">
      <article class="fx-rate-card fx-rate-card--compra">
        <p class="fx-rate-card__label">{{ t('home.fxCompra') }}</p>
        <p class="fx-rate-card__value font-mono-amount">
          {{ formatAmount(compra, 'CRC') }}
        </p>
        <p class="fx-rate-card__meta">{{ t('home.fxUsdCrc') }}</p>
      </article>
      <article class="fx-rate-card fx-rate-card--venta">
        <p class="fx-rate-card__label">{{ t('home.fxVenta') }}</p>
        <p class="fx-rate-card__value font-mono-amount">
          {{ formatAmount(venta, 'CRC') }}
        </p>
        <p class="fx-rate-card__meta">{{ t('home.fxUsdCrc') }}</p>
      </article>
    </div>
    <p v-if="fecha" class="fx-rate-pair__date">{{ t('home.fxDate', { date: fecha }) }}</p>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatAmount } from '@/utils/format'
import { useFxRate } from '@/composables/useFxRate'

defineProps({
  /** Denser layout for filter sheets / panels */
  compact: { type: Boolean, default: true },
})

const { t } = useI18n()
const { rate, compra, venta } = useFxRate()

const show = computed(() => compra.value != null && venta.value != null)
const fecha = computed(() => rate.value?.fecha || '')
</script>

<style scoped>
.fx-rate-pair {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.fx-rate-pair__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.fx-rate-pair__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 8px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--color-bg-muted) 55%, transparent);
  border: 1px solid var(--color-border-subtle);
}

.fx-rate-card {
  box-sizing: border-box;
  padding: 4px 6px;
  min-width: 0;
}

.fx-rate-card__label {
  margin: 0;
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.fx-rate-card__value {
  margin: 3px 0 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  line-height: 1.15;
}

.fx-rate-card--compra .fx-rate-card__value {
  color: var(--color-income);
}

.fx-rate-card--venta .fx-rate-card__value {
  color: var(--color-expense);
}

.fx-rate-card__meta {
  margin: 2px 0 0;
  font-size: 10px;
  color: var(--color-text-muted);
}

.fx-rate-pair__date {
  margin: 0;
  font-size: 10px;
  color: var(--color-text-muted);
  text-align: right;
}

.fx-rate-pair--compact .fx-rate-card__value {
  font-size: var(--font-size-sm);
}
</style>
