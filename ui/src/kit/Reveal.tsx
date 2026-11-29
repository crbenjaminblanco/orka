import { MotiView } from 'moti';
import type { ReactNode } from 'react';
import { Easing, useReducedMotion } from 'react-native-reanimated';

/**
 * Entrada al abrir una pantalla: cada bloque sube un poco mientras aparece, escalonado. El
 * desplazamiento es corto (16 px) para que ninguna tarjeta pase por encima de otra.
 */
/** Como un sitio moderno: el bloque sube 16 px mientras aparece, con una curva que frena al final. */
const RISE_EASING = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Una línea de título que sube y aparece, escalonada por `line` (como los titulares de playbook.com).
 * Úsalo en los títulos grandes; con "reducir movimiento" se muestra quieto.
 */
export function Rise({ children, line = 0 }: { children: ReactNode; line?: number }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <MotiView
      from={{ opacity: 0, translateY: 16 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 600, easing: RISE_EASING, delay: 80 + line * 90 } as never}>
      {children}
    </MotiView>
  );
}

export function Reveal({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <MotiView
      from={{ opacity: 0, translateY: 16 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 600, easing: RISE_EASING, delay: Math.min(index, 6) * 70 } as never}>
      {children}
    </MotiView>
  );
}

/** Sin flote: las tarjetas se quedan quietas (la app no usa efectos de profundidad). */
export function Float({ children }: { children: ReactNode; amplitude?: number; seconds?: number }) {
  return <>{children}</>;
}
