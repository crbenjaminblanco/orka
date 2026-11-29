import { Poppins_300Light, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold } from '@expo-google-fonts/poppins';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import { MonthProvider } from '@/state/MonthProvider';
import { AppThemeProvider, useAppTheme } from '@/theme/ThemeProvider';
import { TabBar } from '@/kit/TabBar';
import { IaPanel } from '@/kit/IaPanel';
import { TopBar } from '@/kit/TopBar';
import { IaPanelProvider, useIaPanel } from '@/state/IaPanel';
import { useSite } from '@/ui/useWide';
import { BreakdownProvider } from '@/state/Breakdown';
import { PrivacyProvider } from '@/state/Privacy';
import { I18nProvider, useI18n } from '@/i18n';
import { AvatarPhotoProvider } from '@/state/AvatarPhoto';
import { AUTH_ENABLED, AuthProvider, useAuth } from '@/state/Auth';
import { SignInScreen } from '@/ui/SignIn';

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
      <I18nProvider>
      <AuthProvider>
      <AvatarPhotoProvider>
      <MonthProvider>
        <PrivacyProvider>
          <BreakdownProvider>
            <IaPanelProvider>
              <Shell />
            </IaPanelProvider>
          </BreakdownProvider>
        </PrivacyProvider>
      </MonthProvider>
      </AvatarPhotoProvider>
      </AuthProvider>
      </I18nProvider>
    </AppThemeProvider>
  );
}

function Shell() {
  const { colors, name } = useAppTheme();
  const auth = useAuth();
  const { locale, t } = useI18n();
  const site = useSite();
  const ia = useIaPanel();
  const pathname = usePathname();
  const signedIn = !AUTH_ENABLED || auth.status === 'signedIn';

  // En el sitio la portada es Panel (el chat queda cerrado); solo un enlace a Orka IA lo abre.
  useEffect(() => {
    if (!site || !signedIn) return;
    if (pathname === '/' || pathname === '/assistant') {
      router.replace('/panel');
      if (pathname === '/assistant') ia.setOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site, signedIn, pathname]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = locale;
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
    document.title = t('common.appTitle');
    document.documentElement.style.backgroundColor = colors.bg;
    document.body.style.backgroundColor = colors.bg;
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', colors.bg);
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach((node) => node.remove());
    const path = window.location.pathname;
    const prefix = path.startsWith('/orka-vista') ? '/orka-vista' : path === '/orka' || path.startsWith('/orka/') ? '/orka' : '';
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/png';
    icon.setAttribute('sizes', '128x128');
    icon.href = `${prefix}/favicon.png`;
    document.head.appendChild(icon);
    const apple = document.createElement('link');
    apple.rel = 'apple-touch-icon';
    apple.href = `${prefix}/favicon.png`;
    document.head.appendChild(apple);
  }, [colors.bg, locale, t]);

  // En la nube: sin sesión de Cognito no se muestra nada de la app.
  if (AUTH_ENABLED && auth.status !== 'signedIn') {
    return (
      <View key={`${name}-${locale}`} style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar style="light" />
        <SignInScreen />
      </View>
    );
  }

  const stack = (
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
        }}>
        <Stack.Screen name="movement/[kind]/[index]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="record/[kind]/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="salary" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="more" options={{ animation: 'slide_from_right' }} />
      </Stack>
  );

  // Un solo árbol para teléfono y sitio: al cruzar 1024 px no se pierde dónde estabas.
  // Al cambiar de tema o idioma se vuelve a pintar todo (key): así ink()/fg() y translate() se
  // leen con el valor nuevo, sin reiniciar la sesión ni los datos (viven más arriba).
  return (
    <View key={`${name}-${locale}`} style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      {site ? <TopBar /> : null}
      <View style={{ flex: 1 }}>
        {stack}
        {site ? <IaPanel /> : null}
      </View>
      {site ? null : <TabBar />}
    </View>
  );
}
