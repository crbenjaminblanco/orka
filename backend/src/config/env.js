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
})

export const env = envSchema.parse(process.env)

export function getCorsOrigins() {
  return env.CORS_ORIGIN.split(',').map((value) => value.trim())
}
