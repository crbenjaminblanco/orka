import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { AppText } from './Text';

/** Vela que corta la "O" (moneda/anillo) sobre la línea del agua. */
const TILE = '#0A3446';
const SAIL ='M23 38C29 31 30 20 27 9C36 15 41 27 43 38Z';

/** Ícono de Orka: anillo teal, vela blanca y horizonte, en azulejo de océano profundo. */
export function OrkaTile({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Orka">
      <Rect width={64} height={64} rx={15} fill={TILE} />
      <Circle cx={32} cy={33} r={17} fill="none" stroke="#2DD4BF" strokeWidth={5} />
      {/* El trazo del color del fondo abre el corte donde la vela y el horizonte cruzan el anillo. */}
      <Path d={SAIL} fill="#F4FAFB" stroke={TILE} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M10 38.5H54" stroke={TILE} strokeWidth={3} />
      <Path d="M12 38.5H52" stroke="#F4FAFB" strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function OrkaLockup({ size = 32 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <OrkaTile size={size} />
      <AppText variant="heading" style={{ fontSize: size * 0.62, letterSpacing: -0.6 }}>
        orka
      </AppText>
    </View>
  );
}
