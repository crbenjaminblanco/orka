/**
 * Catálogo de categorías: id estable en español + nombre visible.
 * `legacy` es el texto que usaban los JSON viejos; el cálculo y la app todavía lo esperan,
 * así que la conversión de lectura lo devuelve igual.
 */
export const CATEGORIES = [
  { id: 'vivienda', nombre: 'Vivienda', legacy: 'Realty' },
  { id: 'alquiler', nombre: 'Alquiler', legacy: 'Rent' },
  { id: 'mantenimiento', nombre: 'Mantenimiento', legacy: 'Santa Ana Mantenimiento' },
  { id: 'servicios_basicos', nombre: 'Servicios básicos', legacy: 'Energy, utilities' },
  { id: 'transporte', nombre: 'Transporte', legacy: 'Transportation' },
  { id: 'bienestar', nombre: 'Bienestar', legacy: 'Wellness, beauty' },
  { id: 'deporte', nombre: 'Deporte', legacy: 'Active sport, fitness' },
  { id: 'seguros', nombre: 'Seguros', legacy: 'Insurances' },
  { id: 'pension_alimentaria', nombre: 'Pensión alimentaria', legacy: 'Child Support' },
  { id: 'suscripciones', nombre: 'Suscripciones', legacy: 'Books, audio, subscriptions' },
  { id: 'streaming', nombre: 'Streaming', legacy: 'TV, Streaming' },
  { id: 'apps', nombre: 'Apps y software', legacy: 'Software, apps, games' },
  { id: 'servicios', nombre: 'Servicios', legacy: 'Servicios' },
  { id: 'familia', nombre: 'Familia', legacy: 'Family' },
  { id: 'salario', nombre: 'Salario', legacy: 'Salario' },
  { id: 'prestamo', nombre: 'Préstamo', legacy: 'Loan, interests' },
]

const BY_LEGACY = new Map(CATEGORIES.map((c) => [c.legacy.toLowerCase(), c]))
const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]))

/** Texto viejo → id. Devuelve null si no está en el catálogo (la migración lo reporta). */
export function categoryIdFromLegacy(text) {
  const key = String(text || '').trim().toLowerCase()
  if (!key) return null
  return BY_LEGACY.get(key)?.id ?? null
}

/** Id → texto viejo, para el cálculo y la app actuales. Un id propio del usuario se devuelve tal cual. */
export function legacyFromCategoryId(id) {
  return BY_ID.get(id)?.legacy ?? id ?? ''
}

/** Tipos de deuda. `label` y `categoria` son los textos viejos que usan los hubs de la app. */
export const LOAN_TYPES = {
  hipoteca: { label: 'Hipoteca', categoria: 'Realty' },
  tasa_cero: { label: 'Tasa 0', categoria: 'Loan, interests' },
  extrafinanciamiento: { label: 'Extrafinanciamiento', categoria: 'Loan, interests' },
  personal: { label: 'Personal', categoria: 'Loan, interests' },
  vehiculo: { label: 'Vehículo', categoria: 'Loan, interests' },
}

export function loanTypeFromLegacy(label, categoria) {
  const l = String(label || '').trim().toLowerCase()
  if (l === 'hipoteca' || String(categoria || '').toLowerCase() === 'realty') return 'hipoteca'
  if (l.includes('tasa 0') || l === '0%') return 'tasa_cero'
  if (l.includes('extrafinanciamiento')) return 'extrafinanciamiento'
  if (l.includes('veh')) return 'vehiculo'
  return 'personal'
}
