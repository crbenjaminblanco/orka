/**
 * Alta, edición y borrado de un registro del usuario. El id del usuario sale del token.
 * Cada escritura usa la clave USER#<sub>, así no alcanza la partición de otra persona.
 */
import { z } from 'zod'
import { HttpError } from '../lib/httpError.js'
import { getRepo } from '../repo/index.js'
import { SK } from '../schema/v2.js'
import { accountToV2, expenseToV2, incomeToV2, loanToV2, propertyToV2 } from '../schema/records.js'

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Usa una fecha YYYY-MM-DD')
const money = z.number().finite()
const moneda = z.enum(['CRC', 'USD'])

const recurrence = z.object({
  frecuencia: z.enum(['mensual', 'quincenal', 'semanal', 'anual']).optional(),
  cada: z.number().int().positive().optional(),
  dias: z.array(z.number().int().min(1).max(31)).optional(),
  agrupar: z.boolean().optional(),
  diasLaborales: z.array(z.enum(['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'])).optional(),
  montoDia: money.nonnegative().optional(),
})

const movement = {
  titulo: z.string().trim().min(1).max(80),
  monto: money.positive(),
  moneda,
  idCuenta: z.string().min(1),
  pago: day,
  categoria: z.string().trim().max(80).optional(),
  grupo: z.string().trim().max(80).optional(),
  propiedad: z.string().trim().max(80).nullable().optional(),
  emision: day.optional(),
  limite: day.optional(),
  recurrencia: recurrence.nullable().optional(),
  archivado: z.boolean().optional(),
  // Marca un cobro como pagado (true) o pendiente (false). `fecha` es el día de ese cobro (emisión o pago).
  pagado: z.object({ fecha: day, valor: z.boolean() }).optional(),
}

const expenseCreate = z.object({ ...movement, prioridad: z.enum(['must', 'need', 'want']).optional() })
const incomeCreate = z.object(movement)
const loanCreate = expenseCreate.extend({
  tipo: z.enum(['hipoteca', 'tasa_cero', 'extrafinanciamiento', 'personal', 'vehiculo']).optional(),
  tasaAnual: z.number().min(0).max(1).optional(),
  cuotas: z.number().int().positive().optional(),
  desde: day.optional(),
  montoOriginal: money.nonnegative().optional(),
  acreedor: z.string().trim().max(80).optional(),
  canceladoEl: day.nullable().optional(),
  autoPago: z.boolean().optional(),
  ultimaCuota: day.optional(),
})
const accountCreate = z.object({
  nombre: z.string().trim().min(1).max(80),
  tipo: z.enum(['efectivo', 'debito', 'credito']),
  monedas: z.array(moneda).min(1),
  red: z.string().trim().max(40).optional(),
  ultimos4: z.string().regex(/^\d{4}$/).optional(),
  corte: z.number().int().min(1).max(31).nullable().optional(),
  pagoDia: z.number().int().min(1).max(31).nullable().optional(),
  limiteDia: z.number().int().min(1).max(31).nullable().optional(),
  saldo: z.object({ CRC: money.optional(), USD: money.optional(), fecha: day }).nullable().optional(),
  archivada: z.boolean().optional(),
})
const propertyCreate = z.object({
  nombre: z.string().trim().min(1).max(80),
  uso: z.enum(['alquiler', 'vivienda']),
})

const partial = (schema) => schema.partial()

const KINDS = {
  expenses: { sk: SK.expense, toV2: expenseToV2, create: expenseCreate, list: 'expenses' },
  income: { sk: SK.income, toV2: incomeToV2, create: incomeCreate, list: 'income' },
  loans: { sk: SK.loan, toV2: loanToV2, create: loanCreate, list: 'loans' },
  accounts: { sk: SK.account, toV2: accountToV2, create: accountCreate, list: 'accounts' },
  properties: { sk: null, toV2: propertyToV2, create: propertyCreate, list: 'propiedades' },
}

function kindOf(name) {
  const kind = KINDS[name]
  if (!kind) throw new HttpError(404, 'No existe ese tipo de registro.', 'not_found')
  return kind
}

async function itemsOf(userId) {
  const repo = await getRepo()
  return { repo, items: await repo.listItems(userId) }
}

function propertyId(items, slug) {
  if (!slug) return undefined
  const found = items.find((it) => it.entidad === 'propiedad' && (it.slug === slug || it.id === slug))
  if (!found) throw new HttpError(400, 'No encontré esa propiedad.', 'invalid')
  return found.id
}

function prepare(body, items) {
  const next = { ...body }
  if ('propiedad' in body) next.idPropiedad = body.propiedad ? propertyId(items, body.propiedad) : null
  if (body.idCuenta) {
    const account = items.find((it) => it.entidad === 'cuenta' && it.id === body.idCuenta)
    if (!account) throw new HttpError(400, 'No encontré esa cuenta.', 'invalid')
  }
  return next
}

function findStored(items, kindName, id) {
  if (kindName === 'properties') {
    return items.find((it) => it.entidad === 'propiedad' && (it.id === id || it.slug === id)) ?? null
  }
  const kind = kindOf(kindName)
  return items.find((it) => it.sk === kind.sk(id)) ?? null
}

async function readBack(repo, userId, kindName, stored) {
  const data = await repo.loadUser(userId)
  if (kindName === 'properties') return data.propiedades.find((p) => p.id === stored.slug) ?? null
  if (kindName === 'accounts') return data.accounts.find((a) => a.id === stored.id) ?? null
  const list = data[kindOf(kindName).list]
  return list.find((row) => row.id === stored.id) ?? null
}

export async function createRecord(userId, kindName, body) {
  const kind = kindOf(kindName)
  const parsed = kind.create.parse(body)
  const { repo, items } = await itemsOf(userId)
  const input = prepare(parsed, items)
  const taken = items.filter((it) => it.entidad === 'propiedad').map((it) => it.slug)
  const item = kindName === 'properties' ? kind.toV2(input, null, taken) : kind.toV2(input, null)
  await repo.putItem(userId, item)
  return readBack(repo, userId, kindName, item)
}

export async function updateRecord(userId, kindName, id, body) {
  const kind = kindOf(kindName)
  const parsed = partial(kind.create).parse(body)
  const { repo, items } = await itemsOf(userId)
  const existing = findStored(items, kindName, id)
  if (!existing || existing.pk && existing.pk !== `USER#${userId}`) throw new HttpError(404, 'No encontré ese registro.', 'not_found')
  const input = prepare(parsed, items)
  const item = kindName === 'properties' ? kind.toV2(input, existing, []) : kind.toV2(input, existing)
  await repo.putItem(userId, item)
  return readBack(repo, userId, kindName, item)
}

export async function deleteRecord(userId, kindName, id) {
  const { repo, items } = await itemsOf(userId)
  const existing = findStored(items, kindName, id)
  if (!existing) throw new HttpError(404, 'No encontré ese registro.', 'not_found')
  const usedBy = items.filter((it) => it.idCuenta === existing.id || it.idPropiedad === existing.id)
  if (kindName === 'accounts' && usedBy.length) {
    const item = accountToV2({ archivada: true }, existing)
    await repo.putItem(userId, item)
    return { archived: true, record: await readBack(repo, userId, kindName, item) }
  }
  if (kindName === 'properties' && usedBy.length) {
    throw new HttpError(409, 'Esta propiedad tiene movimientos. Quítalos antes de borrarla.', 'in_use')
  }
  await repo.deleteItem(userId, existing.sk)
  return { deleted: true }
}
