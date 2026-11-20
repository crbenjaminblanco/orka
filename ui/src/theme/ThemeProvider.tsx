import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { themeColors, type ColorTokens, type ThemeName } from './colors';

export type ThemePref = 'system' | ThemeName;

type ThemeValue = {
  name: ThemeName;
  colors: ColorTokens;
  pref: ThemePref;
  setPref: (pref: ThemePref) => void;
};

const STORAGE_KEY = 'orka.theme';
const ThemeContext = createContext<ThemeValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'light' || stored === 'dark' || stored === 'system') setPrefState(stored);
      })
      .catch(() => {});
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const name: ThemeName = pref === 'system' ? (system === 'light' ? 'light' : 'dark') : pref;
    return {
      name,
      colors: themeColors[name],
      pref,
      setPref: (next) => {
        setPrefState(next);
        AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
      },
    };
  }, [pref, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme debe usarse dentro de AppThemeProvider');
  return value;
}
