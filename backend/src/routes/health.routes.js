import { Router } from 'express'
import { getDataStatus } from '../services/financeService.js'

export const healthRouter = Router()

healthRouter.get('/health', (_req, res) => {
  const data = getDataStatus()
  res.status(data.ok ? 200 : 503).json({
    status: data.ok ? 'ok' : 'degraded',
    service: 'orka-api',
    source: 'json',
  })
})
