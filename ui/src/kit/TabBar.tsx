import { fg, ink, themeTokens } from '@/theme/ink';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname, type Href } from 'expo-router';
import { MotiView } from 'moti';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SFSymbol } from 'sf-symbols-typescript';

import { useI18n } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
import type { IconName } from '@/lib/categories';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamily, layout, space } from '@/theme/tokens';
import { DroneMark, WhaleO } from '@/ui/Brand';
import { AppText } from '@/ui/Text';
import { AppIcon } from './Icon';
import { Tap } from './Tap';

export type TabItem = { href: Href; path: string; label: MessageKey; icon: IconName; active: IconName; sf: SFSymbol; sfActive: SFSymbol };

const LEFT: TabItem[] = [
  { href: '/panel', path: '/panel', label: 'tabs.panel', icon: 'grid-outline', active: 'grid', sf: 'square.grid.2x2', sfActive: 'square.grid.2x2.fill' },
  { href: '/accounts', path: '/accounts', label: 'tabs.accounts', icon: 'card-outline', active: 'card', sf: 'creditcard', sfActive: 'creditcard.fill' },
];
const RIGHT: TabItem[] = [
  { href: '/analysis', path: '/analysis', label: 'tabs.analysis', icon: 'stats-chart-outline', active: 'stats-chart', sf: 'chart.bar', sfActive: 'chart.bar.fill' },
  { href: '/properties', path: '/properties', label: 'tabs.invest', icon: 'business-outline', active: 'business', sf: 'building.2', sfActive: 'building.2.fill' },
];
const AI_PATH = '/';
const AI_ALIASES = new Set(['/', '/assistant']);

/** Las cuatro secciones, en orden: el sitio las muestra como enlaces en la barra de arriba. */
export const SECTIONS: TabItem[] = [...LEFT, ...RIGHT];

export const TAB_PATHS = new Set([...LEFT, ...RIGHT].map((t) => t.path).concat([...AI_ALIASES]));

/** Alto de la barra flotante (sin el margen inferior). */
export const BAR_HEIGHT = 68;
const PAD = 6;
const AI = 52;

/** La O sólida, para sitios chicos. En el botón de la pestaña se usan drones. */
export function OrkaAIMark({ size = 24 }: { size?: number; color?: string; spark?: string }) {
  return <WhaleO size={size} />;
}

/**
 * Barra de pestañas flotante, una sola cápsula como en iOS:
 * cinco lugares, la activa con píldora blanca, y Orka IA al centro en el círculo naranja.
 */
export function TabBar() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const reduced = useReducedMotion();

  if (!TAB_PATHS.has(pathname)) return null;
  const aiActive = AI_ALIASES.has(pathname);
  const spring = reduced ? { type: 'timing', duration: 0 } : { type: 'spring', damping: 22, stiffness: 260, mass: 0.7 };

  const tab = (item: TabItem) => {
    const active = pathname === item.path;
    const color = active ? colors.onPrimary : ink(0.7);
    return (
      <View key={item.label} style={{ flex: 1 }}>
        <Tap
          onPress={() => !active && router.navigate(item.href)}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          accessibilityLabel={t(item.label)}
          scale={0.92}>
          <View style={{ height: BAR_HEIGHT - PAD * 2, alignItems: 'center', justifyContent: 'center' }}>
            <MotiView
              pointerEvents="none"
              animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.85 }}
              transition={spring as never}
              style={{ position: 'absolute', top: 0, bottom: 0, left: 2, right: 2, borderRadius: (BAR_HEIGHT - PAD * 2) / 2, backgroundColor: fg(), borderWidth: 2, borderColor: ink(0.6) }}
            />
            <AppIcon ios={active ? item.sfActive : item.sf} fallback={active ? item.active : item.icon} size={21} color={color} />
            <AppText numberOfLines={1} style={{ marginTop: 3, fontSize: 10, lineHeight: 13, color, fontFamily: active ? fontFamily.semibold : fontFamily.medium }}>
              {t(item.label)}
            </AppText>
          </View>
        </Tap>
      </View>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + space.sm, alignItems: 'center', paddingHorizontal: space.lg }}>
      <View
        accessibilityRole="tablist"
        style={{
          width: '100%',
          maxWidth: layout.appMax - space.lg * 2,
          height: BAR_HEIGHT,
          borderRadius: BAR_HEIGHT / 2,
          overflow: 'hidden',
          borderWidth: 0.5,
          borderColor: ink(0.22),
          paddingHorizontal: PAD,
          flexDirection: 'row',
          alignItems: 'center',
          boxShadow: '0 18px 36px -16px rgba(0,0,0,0.8)',
        }}>
        <BlurView intensity={30} tint="dark" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: themeTokens().raised, opacity: 0.88 }} />
        {LEFT.map(tab)}

        <View style={{ width: AI + 12, alignItems: 'center' }}>
          <Tap
            onPress={() => !aiActive && router.navigate(AI_PATH)}
            accessibilityRole="tab"
            accessibilityState={{ selected: aiActive }}
            accessibilityLabel={t('tabs.ai')}
            scale={0.9}>
            <View
              style={{
                width: AI,
                height: AI,
                borderRadius: AI / 2,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: aiActive ? 2 : 1,
                borderColor: aiActive ? fg() : ink(0.35),
              }}>
              <LinearGradient colors={[...themeTokens().fab] as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              <View style={{ zIndex: 1 }}>
                <DroneMark size={34} />
              </View>
            </View>
          </Tap>
        </View>

        {RIGHT.map(tab)}
      </View>
    </View>
  );
}
