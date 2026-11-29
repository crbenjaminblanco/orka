import { MotiView } from 'moti';
import type { ReactNode } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Entrada al abrir una pantalla: un fundido corto y escalonado, sin moverse de lugar. Así ninguna
 * tarjeta pasa por encima de otra mientras entra.
 */
export function Reveal({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ type: 'timing', duration: 220, delay: Math.min(index, 4) * 40 } as never}>
      {children}
    </MotiView>
  );
}

/** Sin flote: las tarjetas se quedan quietas (la app no usa efectos de profundidad). */
export function Float({ children }: { children: ReactNode; amplitude?: number; seconds?: number }) {
  return <>{children}</>;
}
