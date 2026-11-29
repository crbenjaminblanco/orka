import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { IconName } from '@/lib/categories';
import { OnBg, useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

import { Tap } from './Tap';

const WHITE = '#FFFFFF';

/**
 * Grupo al estilo de la referencia ("Account settings"): contenedor de vidrio translúcido y adentro
 * filas en píldora, separadas por aire. Texto blanco sobre el vidrio.
 */
export function RowGroup({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ borderRadius: radius.card, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassBorder }}>
      <OnBg>
        <View style={{ padding: 8, gap: 8 }}>{children}</View>
      </OnBg>
    </View>
  );
}

/**
 * Fila en píldora: círculo con ícono (contorno fino), título y subtítulo, y a la derecha un valor,
 * un chevron o lo que se pase en `right`. Toda la fila se toca (mínimo 56 pt de alto).
 */
export function Row({
  icon,
  iconColor,
  title,
  subtitle,
  value,
  right,
  onPress,
  accessibilityLabel,
  children,
}: {
  icon: IconName;
  iconColor?: string;
  title: string;
  subtitle?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Contenido extra debajo (por ejemplo, el porqué de un consejo abierto). */
  children?: ReactNode;
}) {
  const { colors } = useAppTheme();
  const body = (
    <View style={{ borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.glassBorder }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.md, paddingVertical: space.sm }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={17} color={iconColor ?? WHITE} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <AppText style={{ fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 20, color: WHITE }}>{title}</AppText>
          {subtitle ? (
            <AppText variant="caption" tone="muted" numberOfLines={2}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {value ? (
          <AppText variant="label" tabular style={{ color: WHITE }}>
            {value}
          </AppText>
        ) : null}
        {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.85)" /> : null)}
      </View>
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Tap onPress={onPress} accessibilityLabel={accessibilityLabel ?? title} scale={0.98}>
      {body}
    </Tap>
  );
}
