import { View, type StyleProp, type ViewStyle } from 'react-native';

import { translate } from '@/i18n';
import type { Currency } from '@/api/types';
import { formatCompact, formatMoney } from '@/lib/format';
import { usePrivacy } from '@/state/Privacy';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

const SIZES = {
  display: { number: 44, soft: 26, spacing: -1.4 },
  lg: { number: 32, soft: 20, spacing: -0.9 },
  md: { number: 22, soft: 15, spacing: -0.4 },
} as const;

const whole = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 0 });
const HIDDEN = '••••••';

/** Formato que respeta "ocultar montos". */
export function useFmt() {
  const { hidden } = usePrivacy();
  return {
    hidden,
    money: (n: number, c: Currency = 'CRC') => (hidden ? HIDDEN : formatMoney(n, c)),
    compact: (n: number, c: Currency = 'CRC') => (hidden ? HIDDEN : formatCompact(n, c)),
  };
}

type Props = {
  amount: number;
  currency?: Currency;
  size?: keyof typeof SIZES;
  color?: string;
  softColor?: string;
  signed?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Monto grande estilo banca: símbolo y céntimos en gris, el número firme. Se oculta con el ojo. */
export function Amount({ amount, currency = 'CRC', size = 'lg', color, softColor, signed, style }: Props) {
  const { colors } = useAppTheme();
  const { hidden } = usePrivacy();
  const s = SIZES[size];
  const value = Math.abs(amount);
  const sign = amount < 0 ? '−' : signed && amount > 0 ? '+' : '';
  const units = Math.trunc(value);
  // Colones sin céntimos (como en las apps de banca en iOS); dólares con sus dos decimales.
  const cents = currency === 'USD' ? `,${String(Math.round((value - units) * 100)).padStart(2, '0')}` : '';
  const tint = color ?? colors.text;
  const soft = softColor ?? colors.subtle;
  const symbol = currency === 'USD' ? '$' : '₡';

  return (
    <View
      style={[{ flexDirection: 'row', alignItems: 'center' }, style]}
      accessible
      accessibilityLabel={hidden ? translate('common.hiddenAmount') : sign === '−' ? translate('common.minus', { amount: formatMoney(value, currency) }) : formatMoney(value, currency)}>
      {/* Símbolo centrado con los números (no pegado abajo). */}
      <AppText style={{ fontFamily: fontFamily.semibold, fontSize: s.soft, color: soft, marginRight: 4 }}>
        {sign}
        {symbol}
      </AppText>
      <AppText style={{ fontFamily: fontFamily.semibold, fontSize: s.number, letterSpacing: s.spacing, color: tint, fontVariant: ['tabular-nums'] }}>
        {hidden ? HIDDEN : whole.format(units)}
      </AppText>
      {!hidden && cents ? (
        <AppText style={{ fontFamily: fontFamily.medium, fontSize: s.soft, color: soft, fontVariant: ['tabular-nums'] }}>{cents}</AppText>
      ) : null}
    </View>
  );
}
