import { translate } from '@/i18n';
import type { MessageKey } from '@/i18n/messages';
/**
 * Cliente mínimo de Cognito (API pública de user pools, sin SDK ni navegador externo).
 * Todo va por HTTPS a cognito-idp; no requiere credenciales de AWS, solo el id del cliente de la app.
 * Errores de Cognito se traducen a mensajes claros en español.
 */
const REGION = process.env.EXPO_PUBLIC_COGNITO_REGION ?? 'us-east-1';
export const CLIENT_ID = process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID ?? '';
const ENDPOINT = `https://cognito-idp.${REGION}.amazonaws.com/`;

export type Tokens = { accessToken: string; idToken?: string; refreshToken?: string; expiresAt: number };
export type SignInResult = { kind: 'done'; tokens: Tokens } | { kind: 'newPassword'; session: string } | { kind: 'confirm' };

export class AuthError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const MESSAGES: Record<string, MessageKey> = {
  NotAuthorizedException: 'authErr.wrong',
  UserNotFoundException: 'authErr.wrong',
  UserNotConfirmedException: 'authErr.unconfirmed',
  UsernameExistsException: 'authErr.exists',
  CodeMismatchException: 'authErr.code',
  ExpiredCodeException: 'authErr.expired',
  InvalidPasswordException: 'authErr.password',
  InvalidParameterException: 'authErr.invalid',
  LimitExceededException: 'authErr.tooMany',
  TooManyRequestsException: 'authErr.tooMany',
  TooManyFailedAttemptsException: 'authErr.tooMany',
  CodeDeliveryFailureException: 'authErr.delivery',
};

async function call<T>(operation: string, body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': `AWSCognitoIdentityProviderService.${operation}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError('network', translate('authErr.network'));
  }
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const type = String(payload.__type ?? '').split('#').pop() ?? 'Unknown';
    throw new AuthError(type, translate(MESSAGES[type] ?? 'authErr.generic'));
  }
  return payload as T;
}

type AuthResult = { AccessToken: string; IdToken?: string; RefreshToken?: string; ExpiresIn: number };
function toTokens(r: AuthResult, refreshToken?: string): Tokens {
  return { accessToken: r.AccessToken, idToken: r.IdToken, refreshToken: r.RefreshToken ?? refreshToken, expiresAt: Date.now() + r.ExpiresIn * 1000 };
}

export async function signIn(email: string, password: string): Promise<SignInResult> {
  try {
    const out = await call<{ AuthenticationResult?: AuthResult; ChallengeName?: string; Session?: string }>('InitiateAuth', {
      ClientId: CLIENT_ID,
      AuthFlow: 'USER_PASSWORD_AUTH',
      AuthParameters: { USERNAME: email, PASSWORD: password },
    });
    if (out.AuthenticationResult) return { kind: 'done', tokens: toTokens(out.AuthenticationResult) };
    if (out.ChallengeName === 'NEW_PASSWORD_REQUIRED' && out.Session) return { kind: 'newPassword', session: out.Session };
    throw new AuthError('challenge', translate('authErr.challenge'));
  } catch (e) {
    if (e instanceof AuthError && e.code === 'UserNotConfirmedException') return { kind: 'confirm' };
    throw e;
  }
}

/** Primera entrada con la contraseña temporal: define la tuya. */
export async function completeNewPassword(email: string, password: string, session: string): Promise<Tokens> {
  const out = await call<{ AuthenticationResult: AuthResult }>('RespondToAuthChallenge', {
    ClientId: CLIENT_ID,
    ChallengeName: 'NEW_PASSWORD_REQUIRED',
    Session: session,
    ChallengeResponses: { USERNAME: email, NEW_PASSWORD: password },
  });
  return toTokens(out.AuthenticationResult);
}

export async function refresh(refreshToken: string): Promise<Tokens> {
  const out = await call<{ AuthenticationResult: AuthResult }>('InitiateAuth', {
    ClientId: CLIENT_ID,
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    AuthParameters: { REFRESH_TOKEN: refreshToken },
  });
  return toTokens(out.AuthenticationResult, refreshToken);
}

export const signUp = (email: string, password: string) =>
  call('SignUp', { ClientId: CLIENT_ID, Username: email, Password: password, UserAttributes: [{ Name: 'email', Value: email }] });
export const confirmSignUp = (email: string, code: string) => call('ConfirmSignUp', { ClientId: CLIENT_ID, Username: email, ConfirmationCode: code });
export const resendCode = (email: string) => call('ResendConfirmationCode', { ClientId: CLIENT_ID, Username: email });
export const forgotPassword = (email: string) => call('ForgotPassword', { ClientId: CLIENT_ID, Username: email });
export const confirmForgotPassword = (email: string, code: string, password: string) =>
  call('ConfirmForgotPassword', { ClientId: CLIENT_ID, Username: email, ConfirmationCode: code, Password: password });
export const changePassword = (accessToken: string, previous: string, next: string) =>
  call('ChangePassword', { AccessToken: accessToken, PreviousPassword: previous, ProposedPassword: next });
export const revoke = (refreshToken: string) => call('RevokeToken', { ClientId: CLIENT_ID, Token: refreshToken });

/** Correo de la cuenta, leído del id token (solo para mostrarlo; la API verifica el access token). */
export function emailOf(idToken?: string): string {
  try {
    const part = idToken?.split('.')[1];
    if (!part) return '';
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as { email?: string };
    return json.email ?? '';
  } catch {
    return '';
  }
}
