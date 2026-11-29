import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getUserProfile, saveUserPhoto } from '../services/financeService.js'
import { financeRouter } from './finance.routes.js'
import { salaryRouter } from './salary.routes.js'
import { fxRouter } from './fx.routes.js'
import { aiRouter } from './ai.routes.js'

export const apiRouter = Router()

apiRouter.get('/v1/me', requireAuth, async (req, res, next) => {
  try {
    const profile = await getUserProfile(req.userId)
    res.json({
      userId: req.userId,
      nombre: profile.nombre,
      foto: profile.foto,
    })
  } catch (error) {
    next(error)
  }
})

apiRouter.put('/v1/me/photo', requireAuth, async (req, res, next) => {
  try {
    const profile = await saveUserPhoto(req.userId, req.body?.foto ?? null)
    res.json({ nombre: profile.nombre, foto: profile.foto })
  } catch (error) {
    next(error)
  }
})

apiRouter.use('/v1/finance', financeRouter)
apiRouter.use('/v1/salary', salaryRouter)
apiRouter.use('/v1/fx', fxRouter)
apiRouter.use('/v1/ai', aiRouter)

export function createAppRouter() {
  const router = Router()
  router.use('/api', apiRouter)
  return router
}
