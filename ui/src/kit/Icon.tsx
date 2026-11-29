import { Ionicons } from '@expo/vector-icons';
import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';

import type { IconName } from '@/lib/categories';

/**
 * Ícono nativo: en iPhone dibuja el SF Symbol (el set de Apple, que sigue el tamaño y peso del
 * sistema); en web y Android cae al ícono equivalente de Ionicons.
 */
export function AppIcon({ ios, fallback, size = 22, color }: { ios: SFSymbol; fallback: IconName; size?: number; color: string }) {
  return (
    <SymbolView
      name={{ ios }}
      size={size}
      tintColor={color}
      weight="medium"
      fallback={<Ionicons name={fallback} size={size} color={color} />}
    />
  );
}
