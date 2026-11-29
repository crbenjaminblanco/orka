import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { useAppTheme } from '@/theme/ThemeProvider';

/**
 * Barra de progreso contra una meta: se llena al aparecer y marca la meta con una rayita.
 * `value` y `target` en porcentaje (0–100).
 */
export function Meter({ value, target, color }: { value: number; target: number; color: string }) {
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const fill = useSharedValue(0);
  const pct = Math.max(0, Math.min(100, value)) / 100;

  useEffect(() => {
    fill.value = reduced ? pct : withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [pct, reduced, fill]);

  const bar = useAnimatedStyle(() => ({ width: fill.value * width }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      // Barra fina y plana, como las de progreso de iOS.
      style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'visible' }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}>
      <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: color }, bar]} />
      <View
        style={{
          position: 'absolute',
          left: `${target}%`,
          top: -3,
          width: 2,
          height: 14,
          borderRadius: 1,
          backgroundColor: colors.text,
          opacity: 0.55,
        }}
      />
    </View>
  );
}
