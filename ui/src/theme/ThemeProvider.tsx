import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { themeColors, type ColorTokens, type ThemeName } from './colors';
import { setInkTheme } from './ink';

export type ThemePref = 'system' | ThemeName;

type ThemeValue = {
  name: ThemeName;
  colors: ColorTokens;
  pref: ThemePref;
  setPref: (pref: ThemePref) => void;
  /** En qué capa se pinta: directo sobre el fondo o dentro de una tarjeta de vidrio. */
  layer?: 'bg' | 'card';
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
    // Sistema por defecto (claro u oscuro según el teléfono o la computadora); se puede fijar a mano.
    const name: ThemeName = pref === 'system' ? (system === 'light' ? 'light' : 'dark') : pref;
    setInkTheme(themeColors[name]);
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

  // Al cambiar de tema se vuelve a montar la app, así ink()/fg() se leen con el tema nuevo.
  return (
    <ThemeContext.Provider value={value}>
      <Fragment key={value.name}>{children}</Fragment>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme debe usarse dentro de AppThemeProvider');
  return value;
}

/**
 * Los contextos de color
 * ya no cambian la paleta: solo marcan la capa (fondo o tarjeta). Se conservan para que los
 * componentes sigan diciendo dónde están.
 */
export const INVERSE: Partial<ColorTokens> = {};
export const ON_BG: Partial<ColorTokens> = {};

function Layer({ layer, children }: { layer: 'bg' | 'card'; children: ReactNode }) {
  const outer = useAppTheme();
  const value = useMemo<ThemeValue>(() => ({ ...outer, layer }), [outer, layer]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function OnDeep({ children }: { children: ReactNode }) {
  return <Layer layer="card">{children}</Layer>;
}

export function OnBg({ children }: { children: ReactNode }) {
  return <Layer layer="bg">{children}</Layer>;
}

export function OnCard({ children }: { children: ReactNode }) {
  return <Layer layer="card">{children}</Layer>;
}
