import { fg } from '@/theme/ink';
import { Rise } from '@/kit/Reveal';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { translate } from '@/i18n';
import { Backdrop } from '@/kit/Ambient';
import { OnBg, useAppTheme } from '@/theme/ThemeProvider';
import { dockClearance, hitSize, layout, space } from '@/theme/tokens';
import { AccountButton } from './AccountMenu';
import { AppText } from './Text';
import { useSite } from './useWide';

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
};

export function Screen({ title, subtitle, back, right, header, children, refreshing, onRefresh, scroll = true }: Props) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  // En el sitio (computadora) el contenido usa el ancho; las secundarias, una columna de lectura.
  const site = useSite();
  const maxWidth = site ? (back ? layout.readMax : layout.siteMax) : layout.appMax;

  // En el sitio la cuenta ya está en la barra de arriba.
  const account = !site && (title || back) ? <AccountButton /> : null;

  const head = (
    <View style={{ paddingTop: site ? space.xl : insets.top + space.md, gap: space.lg }}>
      {title || back || right || account ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: hitSize }}>
          {back && (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              accessibilityRole="button"
              accessibilityLabel={translate('common.back')}
              hitSlop={8}
              style={{
                width: hitSize,
                height: hitSize,
                marginLeft: -space.sm,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="chevron-back" size={26} color={fg()} />
            </Pressable>
          )}
          <View style={{ flex: 1 }}>
            {title ? (
              <Rise>
              <AppText variant={back ? 'heading' : 'title'} accessibilityRole="header" numberOfLines={1}>
                {title}
              </AppText>
              </Rise>
            ) : null}
            {subtitle ? (
              <AppText variant="small" tone="muted" numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {right || account ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {right}
              {account}
            </View>
          ) : null}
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
        paddingHorizontal: site ? space.xxl : space.lg,
        gap: space.lg,
        // En el sitio no hay cápsula abajo que esquivar.
        paddingBottom: site ? space.xxl + space.lg : back ? insets.bottom + space.xl : dockClearance + insets.bottom,
      }}>
      {/* El encabezado va directo sobre el fondo teal: en blanco. El contenido usa tarjetas de vidrio. */}
      <OnBg>{head}</OnBg>
      {children}
    </View>
  );

  // Fondo: diagonal de teal profundo a salvia neblinosa, con una luz que respira.
  const sky = (
    <>
      <Backdrop />
    </>
  );

  if (!scroll)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {sky}
        {body}
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {sky}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined
        }>
        {body}
      </ScrollView>
    </View>
  );
}
