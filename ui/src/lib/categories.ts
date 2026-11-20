import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { Priority } from '@/api/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type CategoryMeta = { label: string; icon: IconName };

const CATEGORY: Record<string, CategoryMeta> = {
  Realty: { label: 'Vivienda', icon: 'home-outline' },
  Rent: { label: 'Alquiler', icon: 'key-outline' },
  'Santa Ana Mantenimiento': { label: 'Mantenimiento', icon: 'leaf-outline' },
  'Energy, utilities': { label: 'Servicios básicos', icon: 'flash-outline' },
  Transportation: { label: 'Transporte', icon: 'car-outline' },
  'Wellness, beauty': { label: 'Bienestar', icon: 'sparkles-outline' },
  'Active sport, fitness': { label: 'Deporte', icon: 'barbell-outline' },
  Insurances: { label: 'Seguros', icon: 'shield-checkmark-outline' },
  'Child Support': { label: 'Pensión alimentaria', icon: 'people-outline' },
  'Books, audio, subscriptions': { label: 'Suscripciones', icon: 'musical-notes-outline' },
  'TV, Streaming': { label: 'Streaming', icon: 'tv-outline' },
  'Software, apps, games': { label: 'Apps y software', icon: 'phone-portrait-outline' },
  Servicios: { label: 'Servicios', icon: 'construct-outline' },
  Family: { label: 'Familia', icon: 'heart-outline' },
  Salario: { label: 'Salario', icon: 'briefcase-outline' },
  'Loan, interests': { label: 'Préstamo', icon: 'card-outline' },
};

export function categoryMeta(categoria?: string): CategoryMeta {
  if (categoria && CATEGORY[categoria]) return CATEGORY[categoria];
  return { label: categoria || 'Otros', icon: 'pricetag-outline' };
}

export const PRIORITY: Record<Priority, { label: string; hint: string }> = {
  must: { label: 'Imprescindible', hint: 'Vivienda, pensión, seguros' },
  need: { label: 'Necesario', hint: 'Transporte, servicios' },
  want: { label: 'Gusto', hint: 'Apps, streaming, bienestar' },
};

export function accountIcon(cuenta: string): IconName {
  const lower = cuenta.toLowerCase();
  if (lower.includes('cash') && !lower.includes('cashback')) return 'wallet-outline';
  if (lower.includes('millas') || lower.includes('cashback') || lower.includes('promerica')) return 'card-outline';
  return 'business-outline';
}
