import { ref, computed } from 'vue'

/** FX payload from backend period/summary (BCCR via Hacienda). */
const rate = ref(null)

export function setFxRate(fx) {
  rate.value = fx || null
}

/** Prefer backend-provided CRC; fall back only if caller still passes rate. */
export function toCrc(amount, currency, fx = rate.value) {
  const n = Number(amount) || 0
  if (!currency || currency === 'CRC') return Math.round(n * 100) / 100
  if (currency === 'USD' && fx?.venta) {
    return Math.round(n * fx.venta * 100) / 100
  }
  return null
}

/** Convert native amount to USD using BCCR venta (CRC ÷ venta). */
export function toUsd(amount, currency, fx = rate.value) {
  const n = Number(amount) || 0
  if (!currency || currency === 'USD') return Math.round(n * 100) / 100
  if (currency === 'CRC' && fx?.venta) {
    return Math.round((n / fx.venta) * 100) / 100
  }
  return null
}

export function useFxRate() {
  return {
    rate,
    venta: computed(() => rate.value?.venta ?? null),
    compra: computed(() => rate.value?.compra ?? null),
    setFxRate,
    toCrc,
    toUsd,
  }
}
