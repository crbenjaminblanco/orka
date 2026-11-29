import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getFinanceBundle, getDataRevision } from '../services/financeService.js'
import { getFinancePeriod } from '../services/financeComputeService.js'
import { recordsRouter } from './records.routes.js'

export const financeRouter = Router()

financeRouter.use(requireAuth)
financeRouter.use(recordsRouter)

financeRouter.get('/revision', async (req, res, next) => {
  try {
    res.json({ revision: await getDataRevision(req.userId) })
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/period', async (req, res, next) => {
  try {
    res.json(await getFinancePeriod(req.query, req.userId))
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/summary', async (req, res, next) => {
  try {
    const period = await getFinancePeriod(req.query, req.userId)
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

financeRouter.get('/', async (req, res, next) => {
  try {
    res.json(await getFinanceBundle(req.userId))
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/accounts', async (req, res, next) => {
  try {
    res.json((await getFinanceBundle(req.userId)).accounts)
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/expenses', async (req, res, next) => {
  try {
    res.json((await getFinanceBundle(req.userId)).expenses)
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/income', async (req, res, next) => {
  try {
    res.json((await getFinanceBundle(req.userId)).income)
  } catch (error) {
    next(error)
  }
})

financeRouter.get('/loans', async (req, res, next) => {
  try {
    res.json((await getFinanceBundle(req.userId)).loans)
  } catch (error) {
    next(error)
  }
})
