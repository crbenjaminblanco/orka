import { fg, ink, liquid, onFg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, View } from 'react-native';

import type { IconName } from '@/lib/categories';
import { useAppTheme } from '@/theme/ThemeProvider';
import { cta, fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { Tap } from './Tap';

/** Píldora de acción con flecha, como "Enviar ↗ / Recibido ↙". */
export function ActionPill({ label, icon, onPress, dark, danger, disabled }: { label: string; icon?: IconName; onPress?: () => void; dark?: boolean; danger?: boolean; disabled?: boolean }) {
  const { colors } = useAppTheme();
  const fg = dark ? colors.onPrimary : danger ? colors.expense : colors.text;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 40,
        paddingHorizontal: 16,
        borderRadius: radius.pill,
        backgroundColor: dark ? colors.primary : colors.surface,
        borderWidth: dark ? 0 : 1,
        borderColor: colors.hairline,
      }}>
      {icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
      <AppText variant="label" style={{ fontSize: 14, color: fg }}>
        {label}
      </AppText>
    </Tap>
  );
}

/** Botón de texto con el padding de Entrar. `glass` es el secundario; `danger` cierra sesión. */
export function CtaButton({ label, onPress, disabled, tone = 'solid', flex }: { label: string; onPress: () => void; disabled?: boolean; tone?: 'solid' | 'glass' | 'danger'; flex?: boolean }) {
  const { colors } = useAppTheme();
  const color = tone === 'solid' ? onFg() : tone === 'danger' ? '#FFFFFF' : fg();
  const button = (
    <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label} scale={0.98} style={{ width: '100%' }}>
      <View
        style={{
          minHeight: cta.minHeight,
          paddingHorizontal: cta.paddingX,
          paddingVertical: cta.paddingY,
          borderRadius: cta.radius,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tone === 'danger' ? colors.expense : tone === 'solid' ? fg() : undefined,
          opacity: disabled ? 0.55 : 1,
          ...(tone === 'glass' ? liquid() : {}),
        }}
      >
        <AppText style={{ fontFamily: fontFamily.semibold, fontSize: cta.fontSize, lineHeight: 22, color, textAlign: 'center' }}>{label}</AppText>
      </View>
    </Tap>
  );
  return flex ? <View style={{ flex: 1 }}>{button}</View> : button;
}

/** Botón redondo de ícono (campana, ajustes, +). */
export function IconCircle({ icon, label, onPress, dark, size = 44 }: { icon: IconName; label: string; onPress?: () => void; dark?: boolean; size?: number }) {
  const { colors } = useAppTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      scale={0.92}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? colors.primary : colors.surface,
        borderWidth: dark ? 0 : 1,
        borderColor: colors.hairline,
      }}>
      <Ionicons name={icon} size={size * 0.44} color={dark ? colors.onPrimary : colors.text} />
    </Tap>
  );
}

/** Acción con ícono en círculo y nombre debajo (como "Ver PIN / Detalles / Congelar"). */
export function QuickAction({ icon, label, onPress, badge }: { icon: IconName; label: string; onPress?: () => void; badge?: string }) {
  const { colors } = useAppTheme();
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ alignItems: 'center', gap: 6, minWidth: 72 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.hairline }}>
        <Ionicons name={icon} size={21} color={colors.primary} />
        {badge ? (
          <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <AppText style={{ color: colors.onPrimary, fontFamily: fontFamily.bold, fontSize: 11 }}>{badge}</AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </Tap>
  );
}

type Option<T extends string> = { value: T; label: string };

/** Control segmentado: carril hundido y la opción activa flota encima como una capa. */
export function Tabs<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useAppTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, padding: 4 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Tap
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            style={{ flex: 1, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? fg() : 'transparent' }}>
            <AppText
              variant="label"
              numberOfLines={1}
              style={{ fontSize: 13.5, color: active ? onFg() : ink(0.72), fontFamily: fontFamily.medium }}>
              {o.label}
            </AppText>
          </Tap>
        );
      })}
    </View>
  );
}

/** Fila de chips con scroll horizontal. */
export function Chips<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Tap
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            style={{
              height: 34,
              paddingHorizontal: 15,
              borderRadius: radius.pill,
              justifyContent: 'center',
              // El activo relleno con la tinta del tema; los demás, apenas un velo con borde fino.
              ...(active ? { backgroundColor: fg(), borderWidth: 1, borderColor: fg() } : liquid()),
            }}>
            <AppText variant="small" style={{ color: active ? onFg() : fg(), fontFamily: fontFamily.medium }}>
              {o.label}
            </AppText>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

/** Variación contra el mes anterior: ▲ 6,9% vs octubre. Para gastos, subir es malo. */
export function Delta({ pct, label, goodWhenUp }: { pct: number; label: string; goodWhenUp?: boolean }) {
  const { colors } = useAppTheme();
  const up = pct >= 0;
  const good = goodWhenUp ? up : !up;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={up ? 'caret-up' : 'caret-down'} size={11} color={good ? colors.income : colors.expense} />
      <AppText variant="caption" style={{ color: good ? colors.income : colors.expense, fontFamily: fontFamily.bold }}>
        {Math.abs(pct).toFixed(1).replace('.', ',')}%
      </AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}
