import { z } from 'zod'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const backendRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..')

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  DATA_DIR: z.string().default(path.join(backendRoot, 'data')),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  AUTH_DISABLED: z
    .string()
    .optional()
    .transform((value) => value !== 'false'),
  /** Cache TTL for BCCR/Hacienda FX (ms). Default 1 hour. */
  FX_CACHE_TTL_MS: z.coerce.number().default(60 * 60 * 1000),
  /** Google AI Studio / Gemini API key (optional â€” AI chat disabled if empty). */
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().optional().default('gemini-flash-lite-latest'),
  /** De dónde salen los datos: `json` (backend/data, un usuario) o `dynamo` (DynamoDB, multiusuario). */
  DATA_SOURCE: z.enum(['json', 'dynamo']).default('dynamo'),
  /** Solo en local: DynamoDB Local en Docker. Vacío = DynamoDB de AWS. */
  DYNAMO_ENDPOINT: z.string().optional().default(''),
  DYNAMO_TABLE: z.string().default('orka'),
  AWS_REGION: z.string().default('us-east-1'),
  /** Solo en AWS: user pool y cliente de Cognito para verificar el token (ver middleware/auth.js). */
  COGNITO_USER_POOL_ID: z.string().optional().default(''),
  COGNITO_CLIENT_ID: z.string().optional().default(''),
})

export const env = envSchema.parse(process.env)

export function getCorsOrigins() {
  return env.CORS_ORIGIN.split(',').map((value) => value.trim())
}
