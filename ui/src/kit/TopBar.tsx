import { fg, glassBlur, ink, themeTokens } from '@/theme/ink';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useI18n } from '@/i18n';
import { fontFamily, layout, space } from '@/theme/tokens';
import { AccountButton } from '@/ui/AccountMenu';
import { DroneMark } from '@/ui/Brand';
import { AppText, GLOWS } from '@/ui/Text';

import { SECTIONS } from './TabBar';


type LinkState = { hovered?: boolean; focused?: boolean; pressed?: boolean };

/** Enlace del menú: texto; la sección actual va en blanco con una raya dorada abajo, como un sitio. */
function NavLink({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      {...({ 'aria-current': active ? 'page' : undefined } as object)}
      style={(state) => {
        const { focused } = state as LinkState;
        return {
          height: layout.topBar,
          paddingHorizontal: space.md,
          justifyContent: 'center',
          outlineStyle: 'none',
          cursor: 'pointer',
          ...(focused ? { boxShadow: `inset 0 0 0 2px ${ink(0.9)}`, borderRadius: 8 } : null),
        } as object;
      }}>
      {(state) => {
        const { hovered } = state as LinkState;
        return (
          <>
            <AppText style={{ fontSize: 15, fontFamily: active ? fontFamily.semibold : fontFamily.medium, color: active || hovered ? fg() : ink(0.68) }}>{label}</AppText>
            {active ? (
              <LinearGradient colors={[...GLOWS.aurora]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: space.md, right: space.md, bottom: 0, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
            ) : null}
          </>
        );
      }}
    </Pressable>
  );
}

/**
 * Menú del sitio (navegador de computadora): marca a la izquierda, secciones como enlaces y tu cuenta.
 * Alineado con el contenido de la página. En el teléfono se usa la cápsula de pestañas.
 */
export function TopBar() {
  const { t } = useI18n();
  const pathname = usePathname();

  return (
    <View
      accessibilityRole="navigation"
      style={{ height: layout.topBar, backgroundColor: themeTokens().raised, ...glassBlur, borderBottomWidth: 1, borderBottomColor: ink(0.1), zIndex: 20 }}>
      <View style={{ flex: 1, width: '100%', maxWidth: layout.siteMax, alignSelf: 'center', paddingHorizontal: space.xxl, flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          onPress={() => router.navigate('/panel')}
          accessibilityRole="link"
          accessibilityLabel="Orka"
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginRight: space.xxl, cursor: 'pointer' } as object}>
          <DroneMark size={32} />
          <AppText style={{ fontFamily: fontFamily.bold, fontSize: 20, letterSpacing: -0.6, color: fg() }}>orka</AppText>
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {SECTIONS.map((item) => {
            const active = pathname === item.path;
            return <NavLink key={item.path} label={t(item.label)} active={active} onPress={() => !active && router.navigate(item.href)} />;
          })}
        </View>

        <View style={{ flex: 1 }} />
        <AccountButton size={32} />
      </View>
    </View>
  );
}
