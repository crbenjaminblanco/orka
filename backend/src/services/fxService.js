import { fetchUsdCrcFromHacienda } from '../lib/bccrFx.js'
import { env } from '../config/env.js'

let cache = null
let inflight = null

function isFresh(entry) {
  if (!entry?.fetchedAt) return false
  return Date.now() - entry.fetchedAt < env.FX_CACHE_TTL_MS
}

/**
 * Cached USD→CRC reference rate (BCCR via Hacienda).
 * Prefer `venta` when converting USD amounts to CRC for spending.
 */
export async function getUsdCrcRate({ force = false } = {}) {
  if (!force && isFresh(cache)) return cache.payload

  if (!force && inflight) return inflight

  inflight = (async () => {
    const rate = await fetchUsdCrcFromHacienda()
    const payload = {
      ...rate,
      fetchedAt: new Date().toISOString(),
    }
    cache = { fetchedAt: Date.now(), payload }
    return payload
  })()

  try {
    return await inflight
  } finally {
    inflight = null
  }
}
