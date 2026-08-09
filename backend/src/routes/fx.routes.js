import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getUsdCrcRate } from '../services/fxService.js'

export const fxRouter = Router()

fxRouter.use(requireAuth)

/** Official BCCR USD/CRC reference (compra/venta) via Hacienda. */
fxRouter.get('/usd-crc', async (req, res, next) => {
  try {
    const force = req.query.refresh === '1' || req.query.refresh === 'true'
    const rate = await getUsdCrcRate({ force })
    res.json(rate)
  } catch (error) {
    next(error)
  }
})
