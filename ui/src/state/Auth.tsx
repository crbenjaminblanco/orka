import { translate } from '@/i18n';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { setAuthToken, setUnauthorizedHandler } from '@/api/client';
import * as cognito from '@/lib/cognito';

/**
 * Sesión de Orka en la nube (Cognito). Se activa solo cuando la app apunta a la API de AWS
 * (EXPO_PUBLIC_COGNITO_CLIENT_ID definido). Sin eso, en local, la app funciona como siempre.
 *
 * La entrada es dentro de la app (correo y contraseña), sin abrir otra página. La sesión se guarda en
 * el llavero del iPhone (en web, en el navegador) y se renueva sola antes de vencer.
 */
export const AUTH_ENABLED = Boolean(cognito.CLIENT_ID);

const KEY = 'orka.session';
async function load(): Promise<cognito.Tokens | null> {
  try {
    const raw = Platform.OS === 'web' ? window.localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as cognito.Tokens) : null;
  } catch {
    return null;
  }
}
async function save(value: cognito.Tokens | null) {
  try {
    const raw = value ? JSON.stringify(value) : null;
    if (Platform.OS === 'web') {
      if (raw) window.localStorage.setItem(KEY, raw);
      else window.localStorage.removeItem(KEY);
    } else if (raw) await SecureStore.setItemAsync(KEY, raw);
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    // Sin almacenamiento la sesión dura lo que dure la app abierta.
  }
}

type Status = 'loading' | 'signedOut' | 'signedIn';
type AuthValue = {
  status: Status;
  email: string;
  signIn: (email: string, password: string) => Promise<cognito.SignInResult>;
  completeNewPassword: (email: string, password: string, session: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  confirmSignUp: (email: string, code: string, password: string) => Promise<void>;
  resendCode: (email: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  confirmForgotPassword: (email: string, code: string, password: string) => Promise<void>;
  changePassword: (previous: string, next: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(AUTH_ENABLED ? 'loading' : 'signedIn');
  const [email, setEmail] = useState('');
  const session = useRef<cognito.Tokens | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = useCallback(async (next: cognito.Tokens | null) => {
    session.current = next;
    setAuthToken(next?.accessToken ?? null);
    setEmail(cognito.emailOf(next?.idToken));
    await save(next);
    setStatus(next ? 'signedIn' : 'signedOut');
    // Renueva 5 minutos antes de que venza, para que nunca te saque a mitad de algo.
    if (timer.current) clearTimeout(timer.current);
    const refreshToken = next?.refreshToken;
    if (next && refreshToken) {
      const wait = Math.max(30_000, next.expiresAt - Date.now() - 5 * 60_000);
      timer.current = setTimeout(() => {
        cognito
          .refresh(refreshToken)
          .then(apply)
          .catch(() => apply(null));
      }, wait);
    }
  }, []);

  // Al abrir: recupera la sesión guardada y la renueva si ya venció o está por vencer.
  useEffect(() => {
    if (!AUTH_ENABLED) return;
    (async () => {
      const saved = await load();
      if (!saved) return apply(null);
      if (saved.expiresAt - Date.now() > 5 * 60_000) return apply(saved);
      if (!saved.refreshToken) return apply(null);
      try {
        await apply(await cognito.refresh(saved.refreshToken));
      } catch {
        await apply(null);
      }
    })();
    const pending = timer;
    return () => {
      if (pending.current) clearTimeout(pending.current);
    };
  }, [apply]);

  // Si la API responde 401 (sesión vencida o revocada), vuelve a la pantalla de entrada.
  useEffect(() => {
    if (!AUTH_ENABLED) return;
    setUnauthorizedHandler(() => {
      apply(null);
    });
    return () => setUnauthorizedHandler(null);
  }, [apply]);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      email,
      signIn: async (mail, password) => {
        const result = await cognito.signIn(mail.trim(), password);
        if (result.kind === 'done') await apply(result.tokens);
        return result;
      },
      completeNewPassword: async (mail, password, s) => apply(await cognito.completeNewPassword(mail.trim(), password, s)),
      signUp: async (mail, password) => {
        await cognito.signUp(mail.trim(), password);
      },
      // Tras confirmar el correo entra directo con la contraseña que acaba de crear.
      confirmSignUp: async (mail, code, password) => {
        await cognito.confirmSignUp(mail.trim(), code.trim());
        const result = await cognito.signIn(mail.trim(), password);
        if (result.kind === 'done') await apply(result.tokens);
      },
      resendCode: async (mail) => {
        await cognito.resendCode(mail.trim());
      },
      forgotPassword: async (mail) => {
        await cognito.forgotPassword(mail.trim());
      },
      confirmForgotPassword: async (mail, code, password) => {
        await cognito.confirmForgotPassword(mail.trim(), code.trim(), password);
        const result = await cognito.signIn(mail.trim(), password);
        if (result.kind === 'done') await apply(result.tokens);
      },
      changePassword: async (previous, next) => {
        if (!session.current) throw new cognito.AuthError('signedOut', translate('authErr.signedOut'));
        await cognito.changePassword(session.current.accessToken, previous, next);
      },
      signOut: async () => {
        const refreshToken = session.current?.refreshToken;
        await apply(null);
        if (refreshToken) cognito.revoke(refreshToken).catch(() => {});
      },
    }),
    [status, email, apply],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return value;
}
