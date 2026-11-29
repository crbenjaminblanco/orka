import { Router } from 'express'
import { createRecord, deleteRecord, updateRecord } from '../services/recordsService.js'

const KINDS = ['expenses', 'income', 'loans', 'accounts', 'properties']

export const recordsRouter = Router()

for (const kind of KINDS) {
  recordsRouter.post(`/${kind}`, async (req, res, next) => {
    try {
      res.status(201).json(await createRecord(req.userId, kind, req.body))
    } catch (error) {
      next(error)
    }
  })
  recordsRouter.put(`/${kind}/:id`, async (req, res, next) => {
    try {
      res.json(await updateRecord(req.userId, kind, req.params.id, req.body))
    } catch (error) {
      next(error)
    }
  })
  recordsRouter.delete(`/${kind}/:id`, async (req, res, next) => {
    try {
      res.json(await deleteRecord(req.userId, kind, req.params.id))
    } catch (error) {
      next(error)
    }
  })
}
