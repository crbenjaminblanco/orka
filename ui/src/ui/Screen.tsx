import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/ThemeProvider';
import { dockClearance, hitSize, layout, space } from '@/theme/tokens';
import { AppText } from './Text';
import { useWide } from './useWide';

type Props = {
  title?: string;
  subtitle?: string;
  /** Pantalla secundaria: muestra "atrás" y no deja espacio para el dock. */
  back?: boolean;
  right?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  /** La pantalla sabe usar dos columnas en pantallas anchas. */
  wide?: boolean;
};

export function Screen({ title, subtitle, back, right, header, children, refreshing, onRefresh, scroll = true, wide }: Props) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isWide = useWide();
  const maxWidth = wide && isWide ? layout.wideMax : layout.appMax;

  const head = (
    <View style={{ paddingTop: insets.top + space.md, gap: space.lg }}>
      {title || back || right ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: hitSize }}>
          {back && (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="button"
              accessibilityLabel="Volver"
              hitSlop={8}
              style={{
                width: hitSize,
                height: hitSize,
                marginLeft: -space.sm,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="chevron-back" size={26} color={colors.text} />
            </Pressable>
          )}
          <View style={{ flex: 1 }}>
            {title ? (
              <AppText variant={back ? 'heading' : 'title'} accessibilityRole="header" numberOfLines={1}>
                {title}
              </AppText>
            ) : null}
            {subtitle ? (
              <AppText variant="small" tone="muted" numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {right}
        </View>
      ) : null}
      {header}
    </View>
  );

  const body = (
    <View
      style={{
        width: '100%',
        maxWidth,
        alignSelf: 'center',
        paddingHorizontal: space.lg,
        gap: space.lg,
        paddingBottom: back ? insets.bottom + space.xl : dockClearance + insets.bottom,
      }}>
      {head}
      {children}
    </View>
  );

  if (!scroll) return <View style={{ flex: 1, backgroundColor: colors.bg }}>{body}</View>;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        ) : undefined
      }>
      {/* Neblina: el fondo se aclara hacia arriba, detrás del encabezado. */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.mist, colors.bg]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360 }}
      />
      {body}
    </ScrollView>
  );
}
