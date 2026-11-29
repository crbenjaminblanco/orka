import { Platform, StyleSheet, Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/tokens';

export type Variant = 'hero' | 'title' | 'heading' | 'body' | 'label' | 'small' | 'caption' | 'overline' | 'stat';
export type Tone = 'default' | 'muted' | 'subtle' | 'primary' | 'income' | 'expense' | 'debt' | 'warning' | 'inverse';

/**
 * Poppins en todo. Títulos en peso medio; `Em` resalta la palabra clave en seminegrita y tinta.
 * la fuente del sistema en el texto y las cifras, para leer rápido y alinear números.
 */
const VARIANTS: Record<Variant, TextStyle> = {
  // Títulos como una app moderna: seminegrita, interletrado cerrado (~-3 %) y alto de línea justo.
  hero: { fontFamily: fontFamily.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.8 },
  title: { fontFamily: fontFamily.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -1.1 },
  heading: { fontFamily: fontFamily.semibold, fontSize: 18, lineHeight: 23, letterSpacing: -0.4 },
  stat: { fontFamily: fontFamily.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5 },
  // Escala al estilo iOS: Body 16, Headline 16 seminegrita, Subhead 14, Footnote 12.
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  small: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: fontFamily.regular, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fontFamily.medium, fontSize: 13.5, lineHeight: 18 },
};

type Props = TextProps & { variant?: Variant; tone?: Tone; tabular?: boolean };

export function AppText({ variant = 'body', tone = 'default', tabular, style, ...rest }: Props) {
  const { colors } = useAppTheme();
  const color: Record<Tone, string> = {
    default: colors.text,
    muted: colors.muted,
    subtle: colors.subtle,
    primary: colors.primary,
    income: colors.income,
    expense: colors.expense,
    debt: colors.debt,
    warning: colors.warning,
    inverse: colors.bg,
  };
  const flat = StyleSheet.flatten([VARIANTS[variant], { color: color[tone] }, tabular && { fontVariant: ['tabular-nums'] }, style]) as TextStyle;
  return <RNText {...rest} style={flat} />;
}

/**
 * Degradados del acento (como el de playbook.com: azul, rosa, rojo, naranja), en variaciones.
 * Cada uno repite su primer color al final para que el brillo fluya sin salto.
 */
export const GLOWS = {
  aurora: ['#2483FF', '#FF66F4', '#FF2753', '#FE7B02'],
  dusk: ['#FF66F4', '#8B7CFF', '#2483FF'],
  ember: ['#FE7B02', '#FF2753', '#FF66F4'],
  ocean: ['#2483FF', '#3DD6E0', '#8B7CFF'],
} as const;
export type Glow = keyof typeof GLOWS;

function glowStyle(glow: Glow): TextStyle {
  const stops = GLOWS[glow];
  if (Platform.OS !== 'web') return { color: stops[1] };
  const loop = [...stops, stops[0]].join(', ');
  return {
    backgroundImage: `linear-gradient(115deg, ${loop})`,
    backgroundSize: '200% 100%',
    backgroundClip: 'text',
    WebkitBackgroundClip: 'text',
    color: 'transparent',
  } as TextStyle;
}

/**
 * Acento (técnica de la referencia): dentro de una frase, la palabra clave va en seminegrita
 * ("Hola, **Benjamin**"). Con `glow`, en degradado que fluye (una por pantalla).
 */
export function Em({ children, glow }: { children: string; glow?: Glow }) {
  const { colors } = useAppTheme();
  // En web, `data-glow` activa el brillo que corre (8 s, definido en public/index.html).
  if (glow) return <RNText {...({ dataSet: { glow } } as object)} style={[{ fontFamily: fontFamily.semibold, paddingBottom: 2 }, glowStyle(glow)]}>{children}</RNText>;
  return <RNText style={{ fontFamily: fontFamily.semibold, color: colors.text }}>{children}</RNText>;
}
