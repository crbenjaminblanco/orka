import { fg } from '@/theme/ink';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { translate } from '@/i18n';
import type { IconName } from '@/lib/categories';
import type { Slice } from '@/lib/finance';
import { formatCompact, formatPercent } from '@/lib/format';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from './Text';

export function ProgressBar({ value, color, track, height = 8 }: { value: number; color: string; track?: string; height?: number }) {
  const { colors } = useAppTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: track ?? colors.surfaceAlt, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color }} />
    </View>
  );
}

/** Lista de barras horizontales con monto y porcentaje: reemplaza las donas. */
export function BarList({ slices, color, limit, onPress }: { slices: Slice[]; color: string; limit?: number; onPress?: (slice: Slice) => void }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const max = slices[0]?.value ?? 0;
  const shown = limit ? slices.slice(0, limit) : slices;
  const rest = limit ? slices.slice(limit) : [];
  const restValue = rest.reduce((s, x) => s + x.value, 0);
  const rows = restValue > 0 ? [...shown, { key: '__rest', label: translate('common.more', { count: rest.length }), value: restValue, count: 0 }] : shown;
  return (
    <View style={{ gap: space.md }}>
      {rows.map((slice) => {
        const share = total > 0 ? (slice.value / total) * 100 : 0;
        const body = (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <AppText variant="small" style={{ flex: 1 }} numberOfLines={1}>
                {slice.label}
              </AppText>
              <AppText variant="small" tone="muted" tabular>
                {formatPercent(share)}
              </AppText>
              <AppText variant="label" tabular style={{ minWidth: 84, textAlign: 'right' }}>
                {formatCompact(slice.value)}
              </AppText>
            </View>
            <ProgressBar value={max > 0 ? (slice.value / max) * 100 : 0} color={color} height={6} />
          </View>
        );
        if (!onPress || slice.key === '__rest') return <View key={slice.key}>{body}</View>;
        return (
          <Pressable key={slice.key} onPress={() => onPress(slice)} accessibilityRole="button">
            {body}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Ícono en círculo gris, como los logos de comercio en una lista bancaria. */
export function IconBadge({ icon, color, background, size = 40 }: { icon: IconName; color?: string; background?: string; size?: number }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background ?? colors.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name={icon} size={size * 0.46} color={color ?? colors.text} />
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    // Encabezado de grupo al estilo iOS: chico y en gris, pegado al grupo que nombra.
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, marginBottom: -space.sm, marginTop: space.xs }}>
      <AppText variant="small" accessibilityRole="header" style={{ fontFamily: fontFamily.medium, color: fg() }}>
        {title}
      </AppText>
      {action && onAction && (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <AppText variant="small" tone="primary" style={{ fontWeight: '700' }}>
            {action}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

export function Divider() {
  const { colors } = useAppTheme();
  return <View style={{ height: 0.5, backgroundColor: colors.border }} />;
}

export function KeyValue({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'income' | 'expense' | 'muted' }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: 6 }}>
      <AppText variant="small" tone="muted" style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText variant={strong ? 'label' : 'small'} tone={tone === 'muted' ? 'muted' : tone} tabular style={{ textAlign: 'right' }}>
        {value}
      </AppText>
    </View>
  );
}
