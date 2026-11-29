import { Poppins_300Light, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold } from '@expo-google-fonts/poppins';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import { MonthProvider } from '@/state/MonthProvider';
import { AppThemeProvider, useAppTheme } from '@/theme/ThemeProvider';
import { TabBar } from '@/kit/TabBar';
import { BreakdownProvider } from '@/state/Breakdown';
import { PrivacyProvider } from '@/state/Privacy';
import { useLocked } from '@/lib/vault';
import { LockScreen } from '@/ui/Lock';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Poppins en toda la interfaz.
  const [loaded, error] = useFonts({
    ...Ionicons.font,
    Poppins_300Light,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  useEffect(() => {
    if (error) throw error;
    if (loaded) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded) return null;

  return (
    <AppThemeProvider>
      <MonthProvider>
        <PrivacyProvider>
          <BreakdownProvider>
            <Shell />
          </BreakdownProvider>
        </PrivacyProvider>
      </MonthProvider>
    </AppThemeProvider>
  );
}

function Shell() {
  const { colors, name } = useAppTheme();
  const locked = useLocked();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = 'es';
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
    document.title = 'Orka · Tus finanzas del mes';
    document.documentElement.style.backgroundColor = colors.bg;
    document.body.style.backgroundColor = colors.bg;
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', colors.bg);
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach((node) => node.remove());
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/svg+xml';
    const prefix = window.location.pathname.startsWith('/orka') ? '/orka' : '';
    icon.href = `${prefix}/orka-tile.svg`;
    document.head.appendChild(icon);
  }, [colors.bg]);

  if (locked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
        <LockScreen />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
        }}>
        <Stack.Screen name="movement/[kind]/[index]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="salary" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="more" options={{ animation: 'slide_from_right' }} />
      </Stack>
      <TabBar />
    </View>
  );
}
