import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { bankColor, bankLabel } from '@/lib/accounts';
import { fontFamily, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { useFmt } from './Amount';

type Props = {
  bank: string;
  type: string;
  debt: number;
  month: number;
  schedule?: string;
  width: number;
  selected?: boolean;
};

/** Tarjeta física del banco: su color, lo que le debes y lo que cobra este mes. */
export function BankCard({ bank, type, debt, month, schedule, width, selected }: Props) {
  const fmt = useFmt();
  const base = bankColor(bank);
  return (
    <View
      style={{
        width,
        height: width * 0.6,
        borderRadius: 26,
        overflow: 'hidden',
        opacity: selected === false ? 0.55 : 1,
        transform: [{ scale: selected === false ? 0.95 : 1 }],
      }}>
      <LinearGradient colors={[base, '#0E1116']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(45,212,191,0.28)', 'rgba(244,114,182,0.28)']}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View style={{ flex: 1, padding: space.lg + 2, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <AppText style={{ color: '#FFFFFF', fontFamily: fontFamily.bold, fontSize: 18 }}>{bankLabel(bank)}</AppText>
            <AppText style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fontFamily.medium, fontSize: 12.5 }}>{type}</AppText>
          </View>
          <View style={{ width: 34, height: 24, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.28)' }} />
        </View>
        <View>
          <AppText style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fontFamily.medium, fontSize: 12.5 }}>{debt > 0 ? 'Le debes' : 'Sin deudas'}</AppText>
          <AppText style={{ color: '#FFFFFF', fontFamily: fontFamily.semibold, fontSize: 28, letterSpacing: -0.6 }}>{debt > 0 ? fmt.money(debt) : '—'}</AppText>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View>
            <AppText style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, fontFamily: fontFamily.medium }}>Este mes</AppText>
            <AppText style={{ color: '#FFFFFF', fontSize: 14, fontFamily: fontFamily.bold }}>{fmt.compact(month)}</AppText>
          </View>
          {schedule ? (
            <View style={{ alignItems: 'flex-end' }}>
              <AppText style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, fontFamily: fontFamily.medium }}>Corte y pago</AppText>
              <AppText style={{ color: '#FFFFFF', fontSize: 14, fontFamily: fontFamily.bold }}>{schedule}</AppText>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
