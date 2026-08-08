import { ZodError } from 'zod'

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Not found' })
}

export function errorHandler(error, _req, res, _next) {
  console.error(error)

  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Validation failed', details: error.flatten() })
    return
  }

  res.status(500).json({ error: 'Internal server error' })
}
