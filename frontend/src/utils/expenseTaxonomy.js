import {
  homeOutline,
  keyOutline,
  carOutline,
  sparklesOutline,
  barbellOutline,
  shieldOutline,
  musicalNotesOutline,
  tvOutline,
  phonePortraitOutline,
  flashOutline,
  peopleOutline,
  heartOutline,
  constructOutline,
  leafOutline,
  pricetagOutline,
  alertCircleOutline,
  checkmarkCircleOutline,
  happyOutline,
} from 'ionicons/icons'

/**
 * Expense category taxonomy: group + subcategory keys for i18n + icons.
 * Raw `categoria` from JSON maps here; unknown → generic.
 */

const CATEGORY_MAP = {
  Realty: { group: 'housing', key: 'realty', icon: homeOutline },
  Rent: { group: 'housing', key: 'rent', icon: keyOutline },
  'Santa Ana Mantenimiento': { group: 'housing', key: 'maintenance', icon: leafOutline },
  'Energy, utilities': { group: 'utilities', key: 'utilities', icon: flashOutline },
  Transportation: { group: 'transport', key: 'transport', icon: carOutline },
  'Wellness, beauty': { group: 'wellness', key: 'wellness', icon: sparklesOutline },
  'Active sport, fitness': { group: 'wellness', key: 'fitness', icon: barbellOutline },
  Insurances: { group: 'protection', key: 'insurance', icon: shieldOutline },
  'Child Support': { group: 'protection', key: 'childSupport', icon: peopleOutline },
  'Books, audio, subscriptions': { group: 'subscriptions', key: 'audio', icon: musicalNotesOutline },
  'TV, Streaming': { group: 'subscriptions', key: 'streaming', icon: tvOutline },
  'Software, apps, games': { group: 'subscriptions', key: 'software', icon: phonePortraitOutline },
  Servicios: { group: 'lifestyle', key: 'services', icon: constructOutline },
  Family: { group: 'lifestyle', key: 'family', icon: heartOutline },
}

const PRIORITY_META = {
  must: { icon: alertCircleOutline, variant: 'must' },
  need: { icon: checkmarkCircleOutline, variant: 'need' },
  want: { icon: happyOutline, variant: 'want' },
}

export function resolveCategoryMeta(categoria) {
  const mapped = CATEGORY_MAP[categoria]
  if (mapped) return mapped
  return { group: 'other', key: 'other', icon: pricetagOutline, raw: categoria }
}

export function resolvePriorityMeta(prioridad) {
  return PRIORITY_META[prioridad] || null
}

export function categoryGroupLabelKey(group) {
  return `categories.groups.${group}`
}

export function categoryLabelKey(key) {
  return `categories.items.${key}`
}
