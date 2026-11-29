import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { messages, type MessageKey } from './messages';

export type Locale = keyof typeof messages;
const KEY = 'orka.locale';

/** Idioma del teléfono o del navegador, si Orka lo tiene; si no, español. */
function deviceLocale(): Locale {
  try {
    const tag = Platform.OS === 'web' ? navigator.language : Intl.DateTimeFormat().resolvedOptions().locale;
    return tag?.toLowerCase().startsWith('en') ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

let current: Locale = deviceLocale();

export function getLocale(): Locale {
  return current;
}

export function translate(key: MessageKey, vars?: Record<string, string | number>): string {
  let text: string = messages[current][key] ?? messages.es[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

type I18nValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

async function readSaved(): Promise<Locale | null> {
  try {
    const raw = Platform.OS === 'web' ? window.localStorage.getItem(KEY) : await AsyncStorage.getItem(KEY);
    return raw === 'en' || raw === 'es' ? raw : null;
  } catch {
    return null;
  }
}

async function writeSaved(locale: Locale) {
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(KEY, locale);
    else await AsyncStorage.setItem(KEY, locale);
  } catch {
    // Sin almacenamiento el idioma dura lo que dure la app abierta.
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(current);

  useEffect(() => {
    readSaved().then((saved) => {
      if (!saved || saved === current) return;
      current = saved;
      setLocaleState(saved);
    });
  }, []);

  const setLocale = useCallback((next: Locale) => {
    current = next;
    setLocaleState(next);
    writeSaved(next);
    if (Platform.OS === 'web') document.documentElement.lang = next;
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => translate(key, vars),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n debe usarse dentro de I18nProvider');
  return value;
}
