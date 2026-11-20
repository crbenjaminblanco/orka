import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';

/**
 * Tarjeta de vidrio con brillo iridiscente (teal del logo, lila y rosa): el saldo y lo más importante.
 * Desenfoque real en el teléfono y en web.
 */
export function Glass({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { name } = useAppTheme();
  const dark = name === 'dark';
  return (
    <View
      style={[
        {
          borderRadius: 28,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.95)',
          shadowColor: '#0E1116',
          shadowOffset: { width: 0, height: 20 },
          shadowOpacity: dark ? 0 : 0.08,
          shadowRadius: 32,
          elevation: 3,
        },
        style,
      ]}>
      <BlurView intensity={40} tint={dark ? 'dark' : 'light'} style={{ position: 'absolute', inset: 0 }} />
      <LinearGradient
        pointerEvents="none"
        colors={
          dark
            ? ['rgba(23,28,34,0.92)', 'rgba(23,28,34,0.82)', 'rgba(45,212,191,0.22)', 'rgba(167,139,250,0.26)', 'rgba(244,114,182,0.24)']
            : ['rgba(255,255,255,0.96)', 'rgba(255,255,255,0.86)', 'rgba(45,212,191,0.24)', 'rgba(167,139,250,0.26)', 'rgba(244,114,182,0.26)']
        }
        locations={[0, 0.42, 0.66, 0.84, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View style={{ padding: space.xl, gap: space.lg }}>{children}</View>
    </View>
  );
}

/** Hoja blanca con tirador, como la lista de transacciones que sube desde abajo. */
export function Sheet({ title, right, children, style }: { title?: string; right?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useAppTheme();
  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.sheet, paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md }, style]}>
      <View style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10 }} />
      {title || right ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
          {title ? (
            <AppText variant="heading" accessibilityRole="header">
              {title}
            </AppText>
          ) : (
            <View />
          )}
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Bloque blanco simple para agrupar contenido. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, name } = useAppTheme();
  return (
    <View
      style={[
        { backgroundColor: colors.surface, borderRadius: radius.card, padding: space.lg, gap: space.md, borderWidth: name === 'dark' ? 1 : 0, borderColor: colors.border },
        style,
      ]}>
      {children}
    </View>
  );
}

/** Título de sección con acción opcional a la derecha. */
export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {action}
    </View>
  );
}
