import { fg, ink, liquid } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Children, createContext, useContext, type ReactNode, useId } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

import type { IconName } from '@/lib/categories';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText, GLOWS, type Glow } from '@/ui/Text';
import { useSite } from '@/ui/useWide';
import { Frost } from './Surfaces';
import { Tap } from './Tap';

const TILE_W = 164;
/** En el sitio los mosaicos se reparten el ancho de la fila. */
const Fill = createContext(false);
const TILE_H = 156;
const RING = 58;

/**
 * "Tu actividad" como "Today's stats" de la referencia: un carrusel horizontal de mosaicos de vidrio
 * que se asoma por el borde derecho (invita a deslizar).
 */
export function ActivityStrip({ children }: { children: ReactNode }) {
  const site = useSite();
  // En la computadora caben todos: una fila de mosaicos, sin deslizar.
  if (site)
    return (
      <Fill.Provider value>
        <View style={{ flexDirection: 'row', gap: space.lg }}>
          {Children.toArray(children).map((child, i) => (
            <View key={i} style={{ flex: 1, minWidth: 0 }}>
              {child}
            </View>
          ))}
        </View>
      </Fill.Provider>
    );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={TILE_W + space.md}
      style={{ marginHorizontal: -space.lg }}
      contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
      {children}
    </ScrollView>
  );
}

/**
 * Mosaico: nombre arriba, cifra con su unidad, y abajo una etiqueta oscura ("Alto", "2031") a la
 * izquierda y el círculo naranja con su anillo de avance a la derecha.
 */
export function ActivityTile({
  icon,
  label,
  value,
  unit,
  badge,
  pct,
  glow = 'aurora',
  onPress,
  accessibilityLabel,
}: {
  icon: IconName;
  label: string;
  value: string;
  unit?: string;
  badge?: string;
  /** Avance del anillo, de 0 a 100. */
  pct: number;
  /** Variación del degradado del círculo (una distinta por mosaico). */
  glow?: Glow;
  onPress?: () => void;
  accessibilityLabel: string;
}) {
  const { colors } = useAppTheme();
  const fill = useContext(Fill);
  return (
    <Tap onPress={onPress} accessibilityLabel={accessibilityLabel} scale={0.97}>
      <View style={{ width: fill ? '100%' : TILE_W, height: TILE_H, borderRadius: radius.card }}>
        <Frost radius={radius.card} />
        <View style={{ flex: 1, padding: space.md + 2, justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <AppText numberOfLines={1} style={{ fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 19, color: colors.muted }}>
              {label}
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <AppText numberOfLines={1} style={{ fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: colors.text }}>
                {value}
              </AppText>
              {unit ? (
                <AppText numberOfLines={1} style={{ flexShrink: 1, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 17, color: colors.muted }}>
                  {unit}
                </AppText>
              ) : null}
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
            {badge ? (
              <View style={{ flexShrink: 1, height: 24, paddingHorizontal: 10, borderRadius: 12, ...liquid('soft'), justifyContent: 'center', marginBottom: 4 }}>
                <AppText numberOfLines={1} style={{ fontFamily: fontFamily.medium, fontSize: 11, lineHeight: 14, color: fg() }}>
                  {badge}
                </AppText>
              </View>
            ) : (
              <View />
            )}
            <RingIcon icon={icon} pct={pct} glow={glow} />
          </View>
        </View>
      </View>
    </Tap>
  );
}

/** Círculo con el ícono en una variación del degradado y, alrededor, un anillo fino que marca el avance. */
function RingIcon({ icon, pct, glow }: { icon: IconName; pct: number; glow: Glow }) {
  const stops = GLOWS[glow];
  const id = `ring-${glow}-${useId().replace(/:/g, '')}`;
  const r = RING / 2 - 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(100, Math.max(0, pct)) / 100;
  return (
    <View style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={RING} height={RING} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {stops.map((color, i) => (
              <Stop key={color} offset={i / (stops.length - 1)} stopColor={color} />
            ))}
          </SvgGradient>
        </Defs>
        <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={ink(0.14)} strokeWidth={3} fill="none" />
        <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={`url(#${id})`} strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </Svg>
      <View style={{ width: RING - 16, height: RING - 16, borderRadius: (RING - 16) / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <LinearGradient colors={[...stops] as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <Ionicons name={icon} size={18} color={fg()} />
      </View>
    </View>
  );
}
