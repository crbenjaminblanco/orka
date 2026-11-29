import type { ViewStyle } from 'react-native';

import type { ColorTokens, ThemeName } from './colors';

export type Level = 1 | 2 | 3;

/**
 * Elevación al estilo iOS: una sola sombra suave teñida de marino, sin cantos ni biseles.
 * Nivel 1 = controles, 2 = tarjetas, 3 = la tarjeta principal.
 */
export function depth(colors: ColorTokens, name: ThemeName, level: Level = 2): ViewStyle {
  const light = name === 'light';
  const ink = light ? '14,54,85' : '0,0,0';
  const a = light ? [0.06, 0.09, 0.13] : [0.3, 0.38, 0.45];
  const y = [4, 10, 18][level - 1];
  const blur = [12, 24, 36][level - 1];
  return { boxShadow: `0 ${y}px ${blur}px -${Math.round(blur / 3)}px rgba(${ink},${a[level - 1]})` } as ViewStyle;
}
