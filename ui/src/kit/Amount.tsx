import { View, type StyleProp, type ViewStyle } from 'react-native';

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
  const cents = currency === 'USD' ? `,${String(Math.round((value - units) * 100)).padStart(2, '0')}` : ',00';
  const tint = color ?? colors.text;
  const soft = softColor ?? colors.subtle;
  const symbol = currency === 'USD' ? '$' : '₡';

  return (
    <View
      style={[{ flexDirection: 'row', alignItems: 'baseline' }, style]}
      accessible
      accessibilityLabel={hidden ? 'Monto oculto' : `${sign === '−' ? 'menos ' : ''}${formatMoney(value, currency)}`}>
      <AppText style={{ fontFamily: fontFamily.medium, fontSize: s.soft, color: soft, marginRight: 4 }}>
        {sign}
        {symbol}
      </AppText>
      <AppText style={{ fontFamily: fontFamily.semibold, fontSize: s.number, letterSpacing: s.spacing, color: tint, fontVariant: ['tabular-nums'] }}>
        {hidden ? HIDDEN : whole.format(units)}
      </AppText>
      {!hidden && (
        <AppText style={{ fontFamily: fontFamily.medium, fontSize: s.soft, color: soft, fontVariant: ['tabular-nums'] }}>{cents}</AppText>
      )}
    </View>
  );
}
