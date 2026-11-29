import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { getCorsOrigins } from './config/env.js'
import { createAppRouter } from './routes/index.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { requestLogger } from './middleware/requestLogger.js'
import { getDataStatus } from './services/financeService.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(cors({ origin: getCorsOrigins() }))
  app.use(express.json({ limit: '1mb' }))
  app.use(requestLogger)

  app.get('/health', async (_req, res, next) => {
    try {
      const data = await getDataStatus()
      res.status(data.ok ? 200 : 503).json({
        status: data.ok ? 'ok' : 'degraded',
        service: 'orka-api',
        source: data.source,
        ...data.detail,
      })
    } catch (error) {
      next(error)
    }
  })

  app.use(createAppRouter())

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
