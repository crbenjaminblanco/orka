import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getFinanceBundle, getDataRevision } from '../services/financeService.js'
import { getFinancePeriod } from '../services/financeComputeService.js'

export const financeRouter = Router()

financeRouter.use(requireAuth)

financeRouter.get('/revision', async (_req, res, next) => {
  try {
    res.json({ revision: getDataRevision() })
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/period', async (req, res, next) => {
  try {
    res.json(await getFinancePeriod(req.query))
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/summary', async (req, res, next) => {
  try {
    const period = await getFinancePeriod(req.query)
    res.json({
      filter: period.filter,
      fx: period.fx,
      counts: period.counts,
      balanceByCurrency: period.balanceByCurrency,
      balanceCombinedCrc: period.balanceCombinedCrc,
    })
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/', async (_req, res, next) => {
  try {
    res.json(getFinanceBundle())
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/accounts', async (_req, res, next) => {
  try {
    res.json(getFinanceBundle().accounts)
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/expenses', async (_req, res, next) => {
  try {
    res.json(getFinanceBundle().expenses)
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/income', async (_req, res, next) => {
  try {
    res.json(getFinanceBundle().income)
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/loans', async (_req, res, next) => {
  try {
    res.json(getFinanceBundle().loans)
  } catch (error) {
    next(error)
  }
})
