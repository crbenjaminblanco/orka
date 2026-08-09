import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { financeRouter } from './finance.routes.js'
import { salaryRouter } from './salary.routes.js'
import { fxRouter } from './fx.routes.js'

export const apiRouter = Router()

apiRouter.get('/v1/me', requireAuth, (req, res) => {
  res.json({ userId: req.userId, mode: 'json' })
})

apiRouter.use('/v1/finance', financeRouter)
apiRouter.use('/v1/salary', salaryRouter)
apiRouter.use('/v1/fx', fxRouter)

export function createAppRouter() {
  const router = Router()
  router.use('/api', apiRouter)
  return router
}
