import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/** Tonos de la ilustración: tarde de lino y latón de día; noche marina con ventanas encendidas. */
const ART = {
  // Monocromo sobre el vidrio teal: blancos translúcidos y un toque naranja (sol y ventanas).
  light: {
    sky: ['rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)'],
    sun: '#FFB27E',
    ground: 'rgba(255,255,255,0.35)',
    near: 'rgba(15,61,56,0.55)',
    side: 'rgba(255,255,255,0.45)',
    far: 'rgba(255,255,255,0.28)',
    window: '#FFD3AE',
    dark: 'rgba(15,61,56,0.4)',
    tree: 'rgba(255,255,255,0.6)',
    hill: ['rgba(255,255,255,0.32)', 'rgba(255,255,255,0.22)'],
    snow: '#FFFFFF',
  },
  dark: {
    sky: ['#0B1322', '#16233D', '#1E2E4C'],
    sun: '#EFE8D8',
    ground: '#1A2640',
    near: '#2B3F66',
    side: '#24365A',
    far: '#1E2E4C',
    window: '#E0BD72',
    dark: '#162238',
    tree: '#3E5B50',
    hill: ['#26385A', '#1D2D4A'],
    snow: '#B4AE9C',
  },
} as const;

/**
 * Ilustraciones propias (sin derechos de terceros) para cada propiedad:
 * edificio de apartamentos, o montañas con cabaña para Zarcero. Cambian con el tema.
 */
export function PropertyArt({ id, height = 120 }: { id: string; height?: number }) {
  const { name } = useAppTheme();
  const c = ART[name];
  const mountain = id === 'zarcero';
  return (
    <View style={{ height, borderRadius: radius.card - 6, overflow: 'hidden' }} accessible={false}>
      <Svg width="100%" height="100%" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`sky-${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.sky[0]} />
            <Stop offset="0.65" stopColor={c.sky[1]} />
            <Stop offset="1" stopColor={c.sky[2]} />
          </LinearGradient>
        </Defs>
        <Rect width="320" height="120" fill={`url(#sky-${id}-${name})`} />
        <Circle cx="250" cy="38" r="18" fill={c.sun} opacity={name === 'dark' ? 0.85 : 0.7} />
        {mountain ? (
          <G>
            <Path d="M0 96 L58 46 L104 82 L156 30 L222 90 L262 62 L320 98 L320 120 L0 120 Z" fill={c.hill[0]} />
            <Path d="M0 106 L70 78 L130 100 L190 72 L260 104 L320 92 L320 120 L0 120 Z" fill={c.hill[1]} />
            <Path d="M150 30 L166 44 L156 42 L146 46 Z" fill={c.snow} />
            <G>
              <Rect x="196" y="86" width="34" height="22" fill={c.near} />
              <Path d="M190 88 L213 70 L236 88 Z" fill={c.near} />
              <Rect x="207" y="94" width="8" height="14" fill={c.window} />
            </G>
          </G>
        ) : (
          <G>
            <Rect x="0" y="104" width="320" height="16" fill={c.ground} />
            <Rect x="36" y="54" width="54" height="54" rx="3" fill={c.side} />
            <Rect x="108" y="22" width="74" height="86" rx="4" fill={c.near} />
            <Rect x="196" y="44" width="58" height="64" rx="3" fill={c.far} />
            {Array.from({ length: 6 }).flatMap((_, row) =>
              Array.from({ length: 3 }).map((__, col) => (
                <Rect
                  key={`${row}-${col}`}
                  x={118 + col * 20}
                  y={32 + row * 12}
                  width="12"
                  height="7"
                  rx="1.5"
                  fill={(row + col) % 3 === 0 ? c.window : c.dark}
                />
              )),
            )}
            <Path d="M262 108 C266 92 272 92 276 108 Z" fill={c.tree} />
            <Path d="M20 108 C24 94 30 94 34 108 Z" fill={c.tree} />
          </G>
        )}
      </Svg>
    </View>
  );
}
