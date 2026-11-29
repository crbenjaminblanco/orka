import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useAppTheme } from '@/theme/ThemeProvider';

/**
 * Resplandor: la luz de neblina que entra por la esquina superior derecha respira
 * despacio (se expande y se apaga un poco en ciclos de 12 segundos), como un fondo de pantalla vivo.
 * Es el único movimiento ambiental de la app. Con "reducir movimiento" queda quieto.
 */
export function SunsetGlow() {
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    t.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, t]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.75 + t.value * 0.25,
    transform: [{ translateX: t.value * -24 }, { translateY: t.value * 18 }, { scale: 1 + t.value * 0.08 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -60, left: -60, right: -60, bottom: 0 }, style]}>
      <LinearGradient
        colors={[colors.glow, 'rgba(169,189,189,0.18)', 'rgba(169,189,189,0)']}
        locations={[0, 0.3, 0.6]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.55 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
}

/**
 * Fondo de toda la app (como la referencia): diagonal de teal profundo arriba a la izquierda a
 * salvia neblinosa abajo a la derecha, con una franja de luz suave cruzando por el medio.
 * La parte más clara se queda lo bastante oscura para que el texto blanco siga leyéndose.
 */
export function Backdrop() {
  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={['#2F534D', '#4A6D67', '#6E8C86', '#7D9893']}
        locations={[0, 0.38, 0.78, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(220,232,229,0.22)', 'rgba(255,255,255,0)']}
        locations={[0.2, 0.55, 0.9]}
        start={{ x: 0, y: 0.15 }}
        end={{ x: 1, y: 0.75 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <SunsetGlow />
    </>
  );
}
