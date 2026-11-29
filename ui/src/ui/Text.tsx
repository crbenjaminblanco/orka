import { StyleSheet, Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { display, fontFamily } from '@/theme/tokens';

export type Variant = 'hero' | 'title' | 'heading' | 'body' | 'label' | 'small' | 'caption' | 'overline' | 'stat';
export type Tone = 'default' | 'muted' | 'subtle' | 'primary' | 'income' | 'expense' | 'debt' | 'warning' | 'inverse';

/**
 * Poppins en todo. Títulos en peso medio; `Em` resalta la palabra clave en seminegrita y tinta.
 * la fuente del sistema en el texto y las cifras, para leer rápido y alinear números.
 */
const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontFamily: fontFamily.semibold, fontSize: 40, lineHeight: 46, letterSpacing: -1.2 },
  title: { fontFamily: display.regular, fontSize: 30, lineHeight: 38, letterSpacing: -0.6 },
  heading: { fontFamily: fontFamily.medium, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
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
 * Acento (técnica de la referencia): dentro de una frase en peso ligero, la palabra clave va en
 * seminegrita y en tinta ("Hola, **Benjamin**"). Úsalo una vez por frase.
 */
export function Em({ children }: { children: string }) {
  const { colors } = useAppTheme();
  return <RNText style={{ fontFamily: fontFamily.semibold, color: colors.text }}>{children}</RNText>;
}
