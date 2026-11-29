import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, View } from 'react-native';

import { translate } from '@/i18n';
import { monthLabel } from '@/lib/dates';
import { useMonth } from '@/state/MonthProvider';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';
import { AppText } from './Text';

type Option<T extends string> = { value: T; label: string };

/** Pestañas en píldora: la activa en negro, las demás como texto. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: space.xs }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: 40,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: active ? colors.primary : 'transparent',
            }}>
            <AppText
              variant="label"
              numberOfLines={1}
              style={{ fontSize: 14, color: active ? colors.onPrimary : colors.muted, fontFamily: active ? fontFamily.bold : fontFamily.semibold }}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ChipRow<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -space.lg }}
      contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={{
              paddingHorizontal: 16,
              height: 38,
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: active ? colors.primary : colors.surface,
            }}>
            <AppText variant="small" style={{ color: active ? colors.onPrimary : colors.text, fontFamily: fontFamily.semibold }}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Mes que se mira: el nombre a la izquierda y flechas redondas a la derecha. */
export function MonthSwitcher() {
  const { colors } = useAppTheme();
  const { month, isCurrent, next, prev, reset } = useMonth();
  const arrow = (icon: 'chevron-back' | 'chevron-forward', onPress: () => void, label: string) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.primarySoft : colors.surface,
      })}>
      <Ionicons name={icon} size={18} color={colors.text} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
        <AppText variant="heading" accessibilityLiveRegion="polite">
          {monthLabel(month)}
        </AppText>
        {!isCurrent && (
          <Pressable onPress={reset} accessibilityRole="button" accessibilityLabel={translate('month.backToCurrent')} hitSlop={8}>
            <AppText variant="caption" style={{ color: colors.brand, fontFamily: fontFamily.bold }}>
              {translate('month.backToToday')}
            </AppText>
          </Pressable>
        )}
      </View>
      {arrow('chevron-back', prev, translate('month.prev'))}
      {arrow('chevron-forward', next, translate('month.next'))}
    </View>
  );
}
