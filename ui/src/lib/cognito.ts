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

const MESSAGES: Record<string, string> = {
  NotAuthorizedException: 'Correo o contraseña incorrectos.',
  UserNotFoundException: 'Correo o contraseña incorrectos.',
  UserNotConfirmedException: 'Confirma tu correo con el código que te enviamos.',
  UsernameExistsException: 'Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.',
  CodeMismatchException: 'Ese código no es correcto.',
  ExpiredCodeException: 'El código venció. Pide uno nuevo.',
  InvalidPasswordException: 'La contraseña necesita 10 caracteres o más, con mayúscula, minúscula y número.',
  InvalidParameterException: 'Revisa los datos: falta algo o no tiene el formato correcto.',
  LimitExceededException: 'Demasiados intentos. Espera unos minutos y vuelve a intentar.',
  TooManyRequestsException: 'Demasiados intentos. Espera unos minutos y vuelve a intentar.',
  TooManyFailedAttemptsException: 'Demasiados intentos. Espera unos minutos y vuelve a intentar.',
  CodeDeliveryFailureException: 'No pudimos enviar el correo. Inténtalo de nuevo.',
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
    throw new AuthError('network', 'Sin conexión. Revisa tu internet e inténtalo de nuevo.');
  }
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const type = String(payload.__type ?? '').split('#').pop() ?? 'Unknown';
    throw new AuthError(type, MESSAGES[type] ?? 'No se pudo completar. Inténtalo de nuevo.');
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
    throw new AuthError('challenge', 'Este paso de inicio de sesión todavía no está disponible en la app.');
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
