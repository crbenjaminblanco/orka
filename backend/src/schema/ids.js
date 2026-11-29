/**
 * ULID sin dependencias: 26 caracteres, ordenables por fecha de creación.
 * Monótono dentro del mismo milisegundo, así el orden de creación se conserva
 * (la migración depende de eso para mantener el orden original de cada lista).
 */
import { randomBytes } from 'node:crypto'

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

let lastTime = -1
let lastRandom = null

function encodeTime(ms) {
  let out = ''
  for (let i = 9; i >= 0; i -= 1) {
    const mod = ms % 32
    out = ALPHABET[mod] + out
    ms = (ms - mod) / 32
  }
  return out
}

function randomDigits() {
  const bytes = randomBytes(16)
  return Array.from({ length: 16 }, (_, i) => bytes[i] % 32)
}

function increment(digits) {
  const next = [...digits]
  for (let i = next.length - 1; i >= 0; i -= 1) {
    if (next[i] < 31) {
      next[i] += 1
      return next
    }
    next[i] = 0
  }
  throw new Error('ULID: se agotó el espacio aleatorio en este milisegundo')
}

export function ulid(now = Date.now()) {
  if (now === lastTime && lastRandom) lastRandom = increment(lastRandom)
  else lastRandom = randomDigits()
  lastTime = now
  return encodeTime(now) + lastRandom.map((d) => ALPHABET[d]).join('')
}

export function isUlid(value) {
  return typeof value === 'string' && /^[0-9A-HJKMNP-TV-Z]{26}$/.test(value)
}
