import { Router } from 'express'
import { getDataStatus } from '../services/financeService.js'

export const healthRouter = Router()

healthRouter.get('/health', async (_req, res, next) => {
  try {
    const data = await getDataStatus()
    res.status(data.ok ? 200 : 503).json({
      status: data.ok ? 'ok' : 'degraded',
      service: 'orka-api',
      source: data.source,
    })
  } catch (error) {
    next(error)
  }
})
