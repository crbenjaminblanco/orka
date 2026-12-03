import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { MotiView } from 'moti';
import { useEffect, useMemo } from 'react';
import { Modal, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Easing, useReducedMotion } from 'react-native-reanimated';

import { isLightTheme } from '@/theme/ink';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

/** Lo que dice la tarjeta: qué se logró, cómo va el mes y un empujón para el siguiente paso. */
export type CelebrationInfo = {
  title: string;
  /** Una línea que motiva: cuánto falta, o que el mes quedó al día. */
  line: string;
  /** Avance del mes de 0 a 1, ya contando este pago. */
  progress: number;
  progressLabel: string;
  /** Mes al día: el confeti sale con todo. */
  complete?: boolean;
};

const DURATION = 2600;
const EASE = Easing.bezier(0.16, 1, 0.3, 1);

type Piece = { dx: number; up: number; fall: number; spin: number; w: number; h: number; color: string; delay: number };

/** Números al azar pero fijos por ráfaga, para que el confeti no cambie a mitad de vuelo. */
function piecesOf(count: number, colors: string[], width: number, height: number, seed: number): Piece[] {
  let s = seed % 233280;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: count }, (_, i) => {
    // Sale hacia arriba en abanico (no en todas direcciones) y cae suave: menos ruido, más elegante.
    const angle = -Math.PI / 2 + (rand() - 0.5) * Math.PI * 0.9;
    const power = 0.45 + rand() * 0.55;
    const ribbon = i % 4 !== 0;
    const size = 6 + rand() * 5;
    return {
      dx: Math.cos(angle) * width * 0.38 * power,
      up: Math.sin(angle) * height * 0.3 * power,
      fall: height * (0.5 + rand() * 0.2),
      spin: (rand() - 0.5) * 900,
      w: ribbon ? size * 0.5 : size,
      h: ribbon ? size * 1.6 : size,
      color: colors[i % colors.length],
      delay: rand() * 120,
    };
  });
}

/**
 * Fiesta al pagar, sobria: confeti en abanico con los colores de Orka y una tarjeta con el avance del mes.
 * La idea es que se sienta el logro y den ganas de pagar lo que falta. Con "reducir movimiento" no hay confeti.
 * `burst` cambia para lanzar otra; 0 la esconde.
 */
export function Celebration({ burst, info, onDone }: { burst: number; info: CelebrationInfo | null; onDone: () => void }) {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const light = isLightTheme();
  const palette = useMemo(() => [colors.income, colors.text, colors.debt, colors.warning], [colors]);
  const pieces = useMemo(
    () => (burst && !reduced ? piecesOf(info?.complete ? 70 : 38, palette, width, height, burst) : []),
    [burst, reduced, info?.complete, palette, width, height],
  );

  useEffect(() => {
    if (!burst) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const timer = setTimeout(onDone, DURATION);
    return () => clearTimeout(timer);
  }, [burst, onDone]);

  if (!burst || !info) return null;
  const pct = Math.max(0, Math.min(1, info.progress));
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onDone}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: space.xl }]}>
        <MotiView
          // Se oscurece de una vez (0,2 s), se queda así y al final se aclara.
          from={{ opacity: 0 }}
          animate={{
            opacity: [
              { value: 1, type: 'timing', duration: 200 },
              { value: 1, type: 'timing', duration: DURATION - 550 },
              { value: 0, type: 'timing', duration: 350 },
            ] as never,
          }}
          // Fondo casi opaco: la atención queda en la tarjeta, no en la pantalla de atrás.
          style={[StyleSheet.absoluteFill, { backgroundColor: light ? 'rgba(240,241,244,0.96)' : 'rgba(8,9,11,0.94)' }]}
        />
        {pieces.map((p, i) => (
          <MotiView
            key={`${burst}-${i}`}
            from={{ opacity: 0, translateX: 0, translateY: 0, rotate: '0deg' }}
            animate={{
              opacity: [1, 1, 0] as never,
              translateX: p.dx,
              translateY: [
                { value: p.up, type: 'timing', duration: 520, easing: Easing.out(Easing.cubic) },
                { value: p.up + p.fall, type: 'timing', duration: 1500, easing: Easing.in(Easing.quad) },
              ] as never,
              rotate: `${p.spin}deg`,
            }}
            transition={{ type: 'timing', duration: 1900, delay: p.delay, easing: Easing.out(Easing.cubic) } as never}
            style={{ position: 'absolute', width: p.w, height: p.h, borderRadius: 2, backgroundColor: p.color }}
          />
        ))}
        <MotiView
          from={{ opacity: 0, translateY: reduced ? 0 : 24, scale: reduced ? 1 : 0.96 }}
          animate={{
            opacity: [
              { value: 1, type: 'timing', duration: 260 },
              { value: 1, type: 'timing', duration: DURATION - 650 },
              { value: 0, type: 'timing', duration: 300 },
            ] as never,
            translateY: 0,
            scale: 1,
          }}
          transition={{ type: 'timing', duration: 500, easing: EASE } as never}
          style={{ width: '100%', maxWidth: 360 }}
          accessibilityLiveRegion="polite">
          {/* Tarjeta sólida (sin vidrio): no se transparenta lo de atrás. */}
          <View style={{ gap: space.md, alignItems: 'center', padding: space.xl, borderRadius: radius.card, backgroundColor: light ? '#FFFFFF' : '#16171A', borderWidth: 1, borderColor: colors.hairline, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 30, shadowOffset: { width: 0, height: 16 }, elevation: 12 }}>
            <MotiView
              from={{ scale: reduced ? 1 : 0.3 }}
              animate={{ scale: 1 }}
              transition={(reduced ? { type: 'timing', duration: 0 } : { type: 'spring', damping: 11, stiffness: 200, delay: 120 }) as never}
              style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.incomeSoft, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.income, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="checkmark" size={28} color="#FFFFFF" />
              </View>
            </MotiView>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <AppText style={{ fontFamily: fontFamily.bold, fontSize: 22, lineHeight: 28, color: colors.text, textAlign: 'center' }}>{info.title}</AppText>
              <AppText variant="small" tone="muted" style={{ textAlign: 'center' }}>
                {info.line}
              </AppText>
            </View>
            <View style={{ alignSelf: 'stretch', gap: 6 }}>
              <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
                {/* La barra se llena hasta el avance nuevo: se ve cómo este pago la empuja. */}
                <MotiView
                  from={{ scaleX: reduced ? pct : Math.max(0, pct - 0.15) }}
                  animate={{ scaleX: pct }}
                  transition={{ type: 'timing', duration: reduced ? 0 : 900, delay: 250, easing: EASE } as never}
                  style={{ width: '100%', height: '100%', borderRadius: radius.pill, backgroundColor: colors.income, transformOrigin: 'left' }}
                />
              </View>
              <AppText variant="caption" tone="muted" tabular style={{ textAlign: 'center' }}>
                {info.progressLabel}
              </AppText>
            </View>
          </View>
        </MotiView>
      </View>
    </Modal>
  );
}
