import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { getSalaryProfile, saveSalaryProfile } from '../services/financeService.js'
import { calculateSalary, DEFAULT_SALARY_INPUTS } from '../lib/salary.js'

export const salaryRouter = Router()

const salarySchema = z.object({
  annualBaseSalary: z.number().nonnegative(),
  extraAmount: z.number().nonnegative().optional(),
  overtime: z.number().nonnegative().optional(),
  bonus: z.number().nonnegative().optional(),
  cajaRate: z.number().min(0).max(1).optional(),
  firstFortnightRate: z.number().min(0).max(1).optional(),
  taxCredit: z.number().nonnegative().optional(),
  firstFortnightPayDay: z.number().int().min(1).max(31).optional(),
  secondFortnightPayDay: z.number().int().min(1).max(31).optional(),
})

salaryRouter.use(requireAuth)

salaryRouter.get('/profile', async (_req, res, next) => {
  try {
    res.json(getSalaryProfile())
  } catch (error) {
    next(error)
  }
})

salaryRouter.put('/profile', async (req, res, next) => {
  try {
    const parsed = salarySchema.parse(req.body)
    res.json(saveSalaryProfile(parsed))
  } catch (error) {
    next(error)
  }
})

salaryRouter.post('/calculate', async (req, res, next) => {
  try {
    const parsed = salarySchema.parse(req.body)
    res.json(calculateSalary({ ...DEFAULT_SALARY_INPUTS, ...parsed }))
  } catch (error) {
    next(error)
  }
})

salaryRouter.get('/calculate', async (_req, res, next) => {
  try {
    res.json(calculateSalary(getSalaryProfile()))
  } catch (error) {
    next(error)
  }
})
