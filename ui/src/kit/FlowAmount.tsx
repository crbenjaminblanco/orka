import { NumberFlow } from 'number-flow-react-native';
import { View } from 'react-native';

import { translate } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { usePrivacy } from '@/state/Privacy';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, systemFont } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

/**
 * Monto protagonista: los dígitos ruedan uno por uno cuando cambia (como un tablero de bolsa).
 * El símbolo va suave; respeta "ocultar montos" y "reducir movimiento".
 */
export function FlowAmount({ amount, color, size = 52 }: { amount: number; color?: string; size?: number }) {
  const { colors } = useAppTheme();
  const { hidden } = usePrivacy();
  const tint = color ?? colors.text;
  const value = Math.round(Math.abs(amount));
  const sign = amount < 0 ? '−' : '';

  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center' }}
      accessible
      accessibilityLabel={hidden ? translate('common.hiddenAmount') : sign ? translate('common.minus', { amount: formatMoney(value, 'CRC') }) : formatMoney(value, 'CRC')}>
      {/* El símbolo va centrado a la altura de los números, más chico y suave. */}
      <AppText style={{ fontFamily: fontFamily.semibold, fontSize: size * 0.56, lineHeight: size * 0.7, color: colors.muted, marginRight: 6 }}>
        {sign}₡
      </AppText>
      {hidden ? (
        <AppText style={{ fontFamily: fontFamily.semibold, fontSize: size, letterSpacing: -size * 0.03, color: tint }}>••••••</AppText>
      ) : (
        <NumberFlow
          value={value}
          locales="es-CR"
          format={{ maximumFractionDigits: 0 }}
          style={{ ...systemFont(fontFamily.semibold), fontSize: size, letterSpacing: -size * 0.035, color: tint }}
        />
      )}
    </View>
  );
}
