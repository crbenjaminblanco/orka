import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

function cssVar(name, fallback) {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

export function withAlpha(color, alpha) {
  const hex = String(color || '').replace('#', '').trim()
  if (!/^[0-9a-f]{3,8}$/i.test(hex)) return color
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex.slice(0, 6)
  const n = Number.parseInt(full, 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function readPalette() {
  return {
    primary: cssVar('--color-primary', '#0a3d52'),
    accent: cssVar('--color-accent', '#0f766e'),
    income: cssVar('--color-income', '#0f766e'),
    expense: cssVar('--color-expense', '#b4233a'),
    loan: cssVar('--color-loan', '#0c5a7a'),
    warning: cssVar('--color-warning', '#a16207'),
    location: cssVar('--color-tag-location', '#0f766e'),
    text: cssVar('--color-text', '#0b1520'),
    textMuted: cssVar('--color-text-muted', '#6b7c88'),
    textSecondary: cssVar('--color-text-secondary', '#3d4f5c'),
    border: cssVar('--color-border-subtle', '#e8eef1'),
    elevated: cssVar('--color-bg-elevated', '#ffffff'),
    inset: cssVar('--color-bg-inset', '#dde5e9'),
    fontFamily: cssVar('--font-family-ui', 'Sora, system-ui, sans-serif'),
    reducedMotion:
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}

/** Chart.js colors from Orka tokens; updates when light/dark class changes. */
export function useChartPalette() {
  const tick = ref(0)
  let observer = null

  onMounted(() => {
    tick.value += 1
    observer = new MutationObserver(() => {
      tick.value += 1
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
  })

  onBeforeUnmount(() => observer?.disconnect())

  return computed(() => {
    void tick.value
    return readPalette()
  })
}

const TONE_TOKEN = {
  must: 'expense',
  protection: 'expense',
  need: 'loan',
  loan: 'loan',
  extra: 'loan',
  transport: 'loan',
  want: 'location',
  wellness: 'location',
  income: 'income',
  salary: 'income',
  zero: 'income',
  lifestyle: 'income',
  aguinaldo: 'accent',
  subscriptions: 'accent',
  mortgage: 'primary',
  housing: 'primary',
  utilities: 'warning',
  credit: 'warning',
  debt: 'warning',
  property: 'primary',
  family: 'loan',
  other: 'textMuted',
}

export function toneColor(tone, palette) {
  const key = TONE_TOKEN[tone] || 'textMuted'
  return palette[key] || palette.textMuted
}
