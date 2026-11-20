import { ref } from 'vue'

const STORAGE_KEY = 'orka.amountFormat'
const LEGACY_KEY = 'amountFormat'

/**
 * Prefer compact (K / M). Ignore legacy `amountFormat=full` written by an older
 * init that always persisted the previous default.
 */
function readStoredMode() {
  if (typeof localStorage === 'undefined') return 'compact'
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'full' || stored === 'compact') return stored
  if (localStorage.getItem(LEGACY_KEY) === 'compact') return 'compact'
  return 'compact'
}

/** Reactive UI preference: `full` | `compact` (K / M). */
export const amountFormatMode = ref(readStoredMode())

export function setAmountFormatMode(mode) {
  const next = mode === 'full' ? 'full' : 'compact'
  amountFormatMode.value = next
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, next)
    localStorage.removeItem(LEGACY_KEY)
  }
  return next
}

export function initAmountFormat() {
  const mode = readStoredMode()
  amountFormatMode.value = mode
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, mode)
    localStorage.removeItem(LEGACY_KEY)
  }
  return mode
}
