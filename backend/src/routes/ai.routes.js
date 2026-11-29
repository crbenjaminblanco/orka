import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  AiConfigError,
  AiUpstreamError,
  chatWithGemini,
  chatWithGeminiStream,
  isAiConfigured,
} from '../services/aiService.js'

export const aiRouter = Router()

aiRouter.use(requireAuth)

aiRouter.get('/status', (_req, res) => {
  res.json({
    configured: isAiConfigured(),
    provider: 'gemini',
  })
})

aiRouter.post('/chat', async (req, res, next) => {
  try {
    const result = await chatWithGemini(req.body, req.userId)
    res.json(result)
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiUpstreamError) {
      res.status(error.status || 502).json({
        error: error.message,
        code: error.code || undefined,
      })
      return
    }
    next(error)
  }
})

/**
 * Chat en streaming (Server-Sent Events). Eventos:
 *   status {text}   Orka está consultando tus datos
 *   delta  {text}   un trozo de la respuesta
 *   done   {reply}  la respuesta completa y ordenada
 *   error  {error, code}
 * Si el cliente se va, se corta también la llamada a Gemini.
 */
aiRouter.post('/chat/stream', async (req, res) => {
  res.status(200)
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.flushHeaders?.()
  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)

  const abort = new AbortController()
  res.on('close', () => {
    if (!res.writableEnded) abort.abort()
  })

  try {
    const result = await chatWithGeminiStream(req.body, req.userId, {
      signal: abort.signal,
      onText: (text) => send('delta', { text }),
      onStatus: (text) => send('status', { text }),
    })
    send('done', result)
  } catch (error) {
    if (abort.signal.aborted) return
    const known = error instanceof AiConfigError || error instanceof AiUpstreamError
    send('error', {
      error: known ? error.message : 'No pude responder ahora. Inténtalo de nuevo.',
      code: (known && error.code) || undefined,
    })
    if (!known) console.error(error)
  } finally {
    if (!res.writableEnded) res.end()
  }
})
