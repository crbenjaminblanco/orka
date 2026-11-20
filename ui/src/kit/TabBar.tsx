import { Ionicons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/lib/categories';
import { useAppTheme } from '@/theme/ThemeProvider';
import { dock, fontFamily, layout } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { Tap } from './Tap';

type Item = { href: Href; path: string; label: string; icon: IconName; active: IconName };

const LEFT: Item[] = [
  { href: '/', path: '/', label: 'Inicio', icon: 'home-outline', active: 'home' },
  { href: '/analysis', path: '/analysis', label: 'Análisis', icon: 'stats-chart-outline', active: 'stats-chart' },
];
const RIGHT: Item[] = [
  { href: '/accounts', path: '/accounts', label: 'Cuentas', icon: 'card-outline', active: 'card' },
  { href: '/properties', path: '/properties', label: 'Inversiones', icon: 'business-outline', active: 'business' },
];

export const TAB_PATHS = new Set(['/', '/analysis', '/assistant', '/accounts', '/properties']);

/** Barra inferior: cuatro secciones y en el centro el botón negro de Orka IA. */
export function TabBar() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  if (!TAB_PATHS.has(pathname)) return null;

  const tab = (item: Item) => {
    const active = pathname === item.path;
    const color = active ? colors.text : colors.subtle;
    return (
      <Tap
        key={item.label}
        onPress={() => !active && router.navigate(item.href)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={item.label}
        scale={0.92}
        style={{ alignItems: 'center', justifyContent: 'center', gap: 3, height: dock.height }}>
        <Ionicons name={active ? item.active : item.icon} size={22} color={color} />
        <AppText style={{ fontSize: 11.5, lineHeight: 14, color, fontFamily: active ? fontFamily.bold : fontFamily.medium }}>{item.label}</AppText>
      </Tap>
    );
  };
  const aiActive = pathname === '/assistant';

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.dock,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingBottom: insets.bottom,
      }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: layout.appMax, alignSelf: 'center' }}>
        {LEFT.map((i) => (
          <View key={i.label} style={{ flex: 1 }}>
            {tab(i)}
          </View>
        ))}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Tap
            onPress={() => !aiActive && router.navigate('/assistant')}
            accessibilityRole="tab"
            accessibilityState={{ selected: aiActive }}
            accessibilityLabel="Orka IA"
            scale={0.9}
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              marginTop: -18,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 4,
              borderColor: colors.bg,
            }}>
            <Ionicons name="sparkles" size={22} color={colors.onPrimary} />
          </Tap>
        </View>
        {RIGHT.map((i) => (
          <View key={i.label} style={{ flex: 1 }}>
            {tab(i)}
          </View>
        ))}
      </View>
    </View>
  );
}
