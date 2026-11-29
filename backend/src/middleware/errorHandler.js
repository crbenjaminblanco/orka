import { ZodError } from 'zod'
import { HttpError } from '../lib/httpError.js'

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Not found' })
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Revisa los datos.', code: 'invalid', details: error.flatten() })
    return
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, code: error.code })
    return
  }

  console.error(error)
  res.status(500).json({ error: 'Internal server error' })
}
