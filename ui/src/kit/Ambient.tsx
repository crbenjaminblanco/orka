import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useAppTheme } from '@/theme/ThemeProvider';

/**
 * Aurora: tres luces frías y difusas (azul, violeta, rosa, los colores del acento) sobre el negro,
 * que derivan muy despacio (ciclo de 16 s), como un fondo de pantalla vivo. Es el único movimiento
 * ambiental de la app. Con "reducir movimiento" queda quieta.
 */
export function SunsetGlow() {
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    t.value = withRepeat(withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, t]);

  const drift = useAnimatedStyle(() => ({
    opacity: 0.85 + t.value * 0.15,
    transform: [{ translateX: t.value * -40 }, { translateY: t.value * 24 }, { scale: 1 + t.value * 0.06 }],
  }));

  const [a, b, c] = colors.aurora;
  // Ids únicos: con varias pantallas montadas, un id repetido apuntaría al degradado de una oculta.
  const uid = useId().replace(/:/g, '');
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -80, left: -80, right: -80, bottom: -80 }, drift]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`aurora-a-${uid}`} cx="22" cy="8" r="48" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={a.color} stopOpacity={a.opacity} />
            <Stop offset="1" stopColor={a.color} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`aurora-b-${uid}`} cx="86" cy="18" r="42" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={b.color} stopOpacity={b.opacity} />
            <Stop offset="1" stopColor={b.color} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`aurora-c-${uid}`} cx="70" cy="96" r="46" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={c.color} stopOpacity={c.opacity} />
            <Stop offset="1" stopColor={c.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#aurora-a-${uid})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#aurora-b-${uid})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#aurora-c-${uid})`} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Fondo de toda la app: casi negro, con la aurora encima y un viñeteado suave abajo
 * para que el contenido siempre tenga contraste.
 */
export function Backdrop() {
  const { colors } = useAppTheme();
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.depthTop }} />
      <SunsetGlow />
      <LinearGradient
        pointerEvents="none"
        colors={[colors.vignette[0], colors.vignette[1]]}
        locations={[0.55, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
    </>
  );
}
