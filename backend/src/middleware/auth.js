import { CognitoJwtVerifier } from 'aws-jwt-verify'
import { env } from '../config/env.js'

/**
 * Identidad del usuario.
 * - En local (AUTH_DISABLED, por defecto) todos son `local`, como siempre.
 * - En AWS exige `Authorization: Bearer <access token de Cognito>` y usa su `sub` como usuario.
 *   El usuario nunca sale del request: solo del token verificado (firma, emisor, cliente, vencimiento).
 */
const verifier =
  !env.AUTH_DISABLED && env.COGNITO_USER_POOL_ID && env.COGNITO_CLIENT_ID
    ? CognitoJwtVerifier.create({ userPoolId: env.COGNITO_USER_POOL_ID, clientId: env.COGNITO_CLIENT_ID, tokenUse: 'access' })
    : null

export async function requireAuth(req, res, next) {
  if (env.AUTH_DISABLED) {
    req.userId = 'local'
    return next()
  }
  if (!verifier) {
    return res.status(500).json({ error: 'Falta configurar Cognito en la API.', code: 'auth_config' })
  }
  const header = req.get('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return res.status(401).json({ error: 'Inicia sesión para ver tus datos.', code: 'unauthenticated' })
  try {
    const payload = await verifier.verify(token)
    req.userId = payload.sub
    return next()
  } catch {
    return res.status(401).json({ error: 'Tu sesión venció. Vuelve a iniciar sesión.', code: 'unauthenticated' })
  }
}
