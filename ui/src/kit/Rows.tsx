import { fg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Image, View } from 'react-native';

import type { IconName } from '@/lib/categories';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { Tap } from './Tap';

/** Círculo con ícono o con iniciales de color (banco). */
export function Avatar({ icon, initials, image, color, tint, size = 44 }: { icon?: IconName; initials?: string; image?: string | null; color?: string; tint?: string; size?: number }) {
  const { colors } = useAppTheme();
  // Un solo estilo en toda la app: círculo teal translúcido (como en la referencia) e ícono o iniciales en blanco.
  // `color` y `tint` (marca del banco, categoría) se aceptan por compatibilidad pero no pintan.
  void color;
  void tint;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {image ? (
        <Image source={{ uri: image }} accessibilityIgnoresInvertColors style={{ width: size, height: size }} />
      ) : initials ? (
        <AppText style={{ color: fg(), fontFamily: fontFamily.semibold, fontSize: size * 0.34 }}>{initials}</AppText>
      ) : icon ? (
        <Ionicons name={icon} size={size * 0.44} color={colors.text} />
      ) : null}
    </View>
  );
}

type RowProps = {
  leading: ReactNode;
  title: string;
  subtitle?: string;
  amount: string;
  amountColor?: string;
  status?: string;
  statusColor?: string;
  statusIcon?: IconName;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** Fila de lista bancaria: avatar, qué es, detalle pequeño, monto y estado en color. */
export function ListRow({ leading, title, subtitle, amount, amountColor, status, statusColor, statusIcon, onPress, accessibilityLabel }: RowProps) {
  const { colors } = useAppTheme();
  return (
    <Tap onPress={onPress} scale={0.985} accessibilityLabel={accessibilityLabel ?? `${title}, ${amount}${status ? `, ${status}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 11 }}>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <AppText variant="label" tabular style={{ color: amountColor ?? colors.text }}>
          {amount}
        </AppText>
        {status ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            {statusIcon ? <Ionicons name={statusIcon} size={11} color={statusColor ?? colors.subtle} /> : null}
            <AppText variant="caption" style={{ color: statusColor ?? colors.subtle, fontFamily: fontFamily.semibold }}>
              {status}
            </AppText>
          </View>
        ) : null}
      </View>
    </Tap>
  );
}

/** Encabezado pequeño de grupo dentro de una lista (por banco o por día). */
export function GroupLabel({ left, right }: { left: ReactNode; right?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingTop: space.md, paddingBottom: 2 }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>{left}</View>
      {right ? (
        <AppText variant="caption" tone="muted" tabular>
          {right}
        </AppText>
      ) : null}
    </View>
  );
}
