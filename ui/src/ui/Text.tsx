import { Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/tokens';

export type Variant = 'hero' | 'title' | 'heading' | 'body' | 'label' | 'small' | 'caption' | 'overline' | 'stat';
export type Tone = 'default' | 'muted' | 'subtle' | 'primary' | 'income' | 'expense' | 'debt' | 'warning' | 'inverse';

const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontFamily: fontFamily.semibold, fontSize: 40, lineHeight: 46, letterSpacing: -1 },
  title: { fontFamily: fontFamily.medium, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  heading: { fontFamily: fontFamily.semibold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3 },
  stat: { fontFamily: fontFamily.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: fontFamily.semibold, fontSize: 15.5, lineHeight: 20, letterSpacing: -0.1 },
  small: { fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fontFamily.medium, fontSize: 12.5, lineHeight: 17 },
  // Etiqueta corta sobre un número: en minúsculas normales, sin gritar.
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
  return (
    <RNText
      {...rest}
      style={[
        VARIANTS[variant],
        { color: color[tone] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
