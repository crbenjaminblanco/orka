import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { translate } from '@/i18n';
import type { Account } from '@/api/types';
import { bankLabel } from '@/lib/accounts';
import { shortDate } from '@/lib/dates';
import { depth } from '@/theme/depth';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText, GLOWS } from '@/ui/Text';
import { Frost } from './Surfaces';
import { useFmt } from './Amount';

type Props = {
  bank: string;
  type: string;
  /** Saldo pendiente de los financiamientos (extrafinanciamientos, tasa 0, hipoteca). */
  debt: number;
  month: number;
  schedule?: string;
  width: number;
  selected?: boolean;
  /** Plástico y saldo real según el banco, si los tienes cargados. */
  card?: Account['tarjeta'];
  balance?: Account['saldo_actual'];
};

/**
 * Tarjeta de la cuenta con el mismo vidrio que el resto: fondo translúcido, borde de luz
 * y texto blanco. El contenido sigue siendo el de una tarjeta de banco.
 */
export function BankCard({ bank, type, debt, month, schedule, width, selected, card, balance }: Props) {
  const fmt = useFmt();
  const { colors, name } = useAppTheme();

  const stats = [
    balance ? { label: translate('bank.financing'), value: debt > 0 ? fmt.compact(debt) : translate('bank.nothing') } : null,
    { label: translate('bank.thisMonth'), value: fmt.compact(month) },
    schedule ? { label: translate('bank.cutAndPay'), value: schedule } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <View
      style={{
        width,
        borderRadius: radius.card,
        overflow: 'hidden',
        // Las otras apenas bajan; la elegida se marca sola: borde de luz, brillo azul y franja de degradado.
        opacity: selected === false ? 0.85 : 1,
        ...depth(colors, name, 2),
        ...(selected ? { boxShadow: '0 0 0 1.5px rgba(124,140,255,0.85), 0 14px 40px -14px rgba(36,131,255,0.55)' } : null),
      }}>
      <Frost radius={radius.card} />
      {selected ? (
        <LinearGradient colors={[...GLOWS.aurora]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }} />
      ) : null}
      <View style={{ padding: space.lg, gap: space.lg }}>
        <View>
          <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 17, lineHeight: 22 }} numberOfLines={1}>
            {bankLabel(bank)}
          </AppText>
          <AppText variant="small" tone="muted" numberOfLines={1}>
            {card ? `${card.red} •••• ${card.ultimos4}` : type}
          </AppText>
        </View>

        <View style={{ gap: 10 }}>
          <View>
            <AppText variant="caption" tone="muted">
              {balance ? translate('bank.balanceAt', { date: shortDate(balance.fecha) }) : debt > 0 ? translate('bank.youOwe') : translate('bank.noDebt')}
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <AppText tabular numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 32, lineHeight: 38, letterSpacing: -0.8 }}>
                {balance ? fmt.money(balance.CRC) : debt > 0 ? fmt.money(debt) : '—'}
              </AppText>
              {balance && balance.USD > 0 ? (
                <AppText tabular variant="small" tone="muted">
                  + {fmt.money(balance.USD, 'USD')}
                </AppText>
              ) : null}
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: space.lg }}>
            {stats.map((st) => (
              <View key={st.label} style={{ flexShrink: 1 }}>
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  {st.label}
                </AppText>
                <AppText tabular variant="small" style={{ fontFamily: fontFamily.semibold }} numberOfLines={1}>
                  {st.value}
                </AppText>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
