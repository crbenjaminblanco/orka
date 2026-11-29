import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { MessageKey } from '@/i18n/messages';
import { translate } from '@/i18n';
import type { Priority } from '@/api/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type CategoryMeta = { label: string; icon: IconName };
type CategoryDef = { key: MessageKey; icon: IconName };

const CATEGORY: Record<string, CategoryDef> = {
  Realty: { key: 'cat.realty', icon: 'home-outline' },
  Rent: { key: 'cat.rent', icon: 'key-outline' },
  'Santa Ana Mantenimiento': { key: 'cat.maint', icon: 'leaf-outline' },
  'Energy, utilities': { key: 'cat.utilities', icon: 'flash-outline' },
  Transportation: { key: 'cat.transport', icon: 'car-outline' },
  'Wellness, beauty': { key: 'cat.wellness', icon: 'sparkles-outline' },
  'Active sport, fitness': { key: 'cat.sport', icon: 'barbell-outline' },
  Insurances: { key: 'cat.insurance', icon: 'shield-checkmark-outline' },
  'Child Support': { key: 'cat.child', icon: 'people-outline' },
  'Books, audio, subscriptions': { key: 'cat.subs', icon: 'musical-notes-outline' },
  'TV, Streaming': { key: 'cat.streaming', icon: 'tv-outline' },
  'Software, apps, games': { key: 'cat.apps', icon: 'phone-portrait-outline' },
  Servicios: { key: 'cat.services', icon: 'construct-outline' },
  Family: { key: 'cat.family', icon: 'heart-outline' },
  Salario: { key: 'cat.salary', icon: 'briefcase-outline' },
  'Loan, interests': { key: 'cat.loan', icon: 'card-outline' },
};

export function categoryMeta(categoria?: string): CategoryMeta {
  const found = categoria ? CATEGORY[categoria] : undefined;
  if (found) return { label: translate(found.key), icon: found.icon };
  return { label: categoria || translate('common.other'), icon: 'pricetag-outline' };
}

const PRIORITY_KEY: Record<Priority, { label: MessageKey; hint: MessageKey }> = {
  must: { label: 'priority.must', hint: 'priority.mustHint' },
  need: { label: 'priority.need', hint: 'priority.needHint' },
  want: { label: 'priority.want', hint: 'priority.wantHint' },
};

export function priorityOf(priority: Priority) {
  const key = PRIORITY_KEY[priority];
  return { label: translate(key.label), hint: translate(key.hint) };
}

/** @deprecated Usa priorityOf para que el idioma cambie en pantalla. */
export const PRIORITY: Record<Priority, { label: string; hint: string }> = {
  get must() {
    return priorityOf('must');
  },
  get need() {
    return priorityOf('need');
  },
  get want() {
    return priorityOf('want');
  },
};

export function accountIcon(cuenta: string): IconName {
  const lower = cuenta.toLowerCase();
  if (lower.includes('cash') && !lower.includes('cashback')) return 'wallet-outline';
  if (lower.includes('millas') || lower.includes('cashback') || lower.includes('promerica')) return 'card-outline';
  return 'business-outline';
}
