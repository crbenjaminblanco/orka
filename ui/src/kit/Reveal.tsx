import { MotiView } from 'moti';
import type { ReactNode } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Entrada al abrir una pantalla: el bloque sube un poco, escalonado.
 * Solo se desliza (sin desvanecer): el contenido se lee aunque la animación no llegue a correr.
 */
export function Reveal({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <MotiView
      from={{ translateY: 12 }}
      animate={{ translateY: 0 }}
      transition={{ type: 'timing', duration: 360, delay: index * 60 } as never}>
      {children}
    </MotiView>
  );
}
