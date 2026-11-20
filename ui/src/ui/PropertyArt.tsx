import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { radius } from '@/theme/tokens';

/**
 * Ilustraciones propias (sin derechos de terceros) para cada propiedad:
 * edificio de apartamentos al atardecer, o montañas con cabaña para Zarcero.
 */
export function PropertyArt({ id, height = 120 }: { id: string; height?: number }) {
  const mountain = id === 'zarcero';
  return (
    <View style={{ height, borderRadius: radius.card - 6, overflow: 'hidden' }} accessible={false}>
      <Svg width="100%" height="100%" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={mountain ? '#CFE6E2' : '#DCE4F7'} />
            <Stop offset="0.65" stopColor={mountain ? '#EEF4EC' : '#F6E7EE'} />
            <Stop offset="1" stopColor="#F7F8FA" />
          </LinearGradient>
          <LinearGradient id={`glow-${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#2DD4BF" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#F472B6" stopOpacity="0.25" />
          </LinearGradient>
        </Defs>
        <Rect width="320" height="120" fill={`url(#sky-${id})`} />
        <Circle cx="250" cy="40" r="22" fill={`url(#glow-${id})`} />
        {mountain ? (
          <G>
            <Path d="M0 96 L58 46 L104 82 L156 30 L222 90 L262 62 L320 98 L320 120 L0 120 Z" fill="#B9D3CC" />
            <Path d="M0 106 L70 78 L130 100 L190 72 L260 104 L320 92 L320 120 L0 120 Z" fill="#8FB5AA" />
            <Path d="M150 30 L166 44 L156 42 L146 46 Z" fill="#F7F8FA" />
            <G>
              <Rect x="196" y="86" width="34" height="22" fill="#0E1116" />
              <Path d="M190 88 L213 70 L236 88 Z" fill="#0E1116" />
              <Rect x="207" y="94" width="8" height="14" fill="#F2C46D" />
            </G>
          </G>
        ) : (
          <G>
            <Rect x="0" y="104" width="320" height="16" fill="#E5E9EE" />
            <Rect x="36" y="54" width="54" height="54" rx="3" fill="#C7D0DB" />
            <Rect x="108" y="22" width="74" height="86" rx="4" fill="#0E1116" />
            <Rect x="196" y="44" width="58" height="64" rx="3" fill="#9AA6B4" />
            {Array.from({ length: 6 }).flatMap((_, row) =>
              Array.from({ length: 3 }).map((__, col) => (
                <Rect
                  key={`${row}-${col}`}
                  x={118 + col * 20}
                  y={32 + row * 12}
                  width="12"
                  height="7"
                  rx="1.5"
                  fill={(row + col) % 3 === 0 ? '#F2C46D' : '#3A4350'}
                />
              )),
            )}
            <Path d="M262 108 C266 92 272 92 276 108 Z" fill="#7FA99A" />
            <Path d="M20 108 C24 94 30 94 34 108 Z" fill="#7FA99A" />
          </G>
        )}
      </Svg>
    </View>
  );
}
