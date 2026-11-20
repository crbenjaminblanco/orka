import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEY = 'orka.hideAmounts';
const PrivacyContext = createContext<{ hidden: boolean; toggle: () => void }>({ hidden: false, toggle: () => {} });

/** Ocultar montos con el ojo: útil al abrir la app en público. Se recuerda entre visitas. */
export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setHidden(v === '1'))
      .catch(() => {});
  }, []);
  const value = useMemo(
    () => ({
      hidden,
      toggle: () =>
        setHidden((h) => {
          AsyncStorage.setItem(KEY, h ? '0' : '1').catch(() => {});
          return !h;
        }),
    }),
    [hidden],
  );
  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export const usePrivacy = () => useContext(PrivacyContext);
