import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  AiConfigError,
  AiUpstreamError,
  chatWithGemini,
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
