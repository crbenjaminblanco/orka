/**
 * Alta y edición de un registro v2. Solo campos que el mes no calcula.
 * El dinero entra en colones o dólares (2 decimales) y se guarda en céntimos.
 * `creado` no se pisa. `legado` no se escribe.
 */
import { roundMoney } from '../lib/money.js'
import { categoryIdFromLegacy, LOAN_TYPES, loanTypeFromLegacy } from './catalog.js'
import { ulid } from './ids.js'
import { SK } from './v2.js'

const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''))

function cents(value) {
  if (value == null || value === '') return undefined
  return Math.round(roundMoney(value) * 100)
}

function day(value) {
  if (!value) return undefined
  return String(value).slice(0, 10)
}

function stamp(existing) {
  const now = new Date().toISOString()
  return { creado: existing?.creado || now, actualizado: now }
}

function recurrence(body, existing) {
  if (body.recurrencia === null) return undefined
  if (body.recurrencia === undefined) return existing?.recurrencia
  const rec = body.recurrencia
  const prev = existing?.recurrencia
  return clean({
    frecuencia: rec.frecuencia || prev?.frecuencia || 'mensual',
    cada: rec.cada ?? prev?.cada,
    dias: rec.dias ?? prev?.dias,
    agrupar: rec.agrupar ?? prev?.agrupar,
    diasLaborales: rec.diasLaborales ?? prev?.diasLaborales,
    montoDiaCentimos: rec.montoDia != null ? cents(rec.montoDia) : prev?.montoDiaCentimos,
  })
}

function category(value, existing) {
  if (value === undefined) return existing?.categoria
  if (!value) return undefined
  return categoryIdFromLegacy(value) ?? value
}

/** Pagado o pendiente por día del cobro. Así un gasto que se repite guarda cada mes por separado. */
function payments(body, existing) {
  const prev = existing?.pagos
  if (!body.pagado) return prev
  return { ...(prev || {}), [day(body.pagado.fecha)]: body.pagado.valor }
}

/** Gasto o ingreso. `skOf` arma la clave. */
export function movementToV2(body, existing, { entidad, skOf }) {
  const id = existing?.id || ulid()
  return clean({
    sk: skOf(id),
    entidad,
    id,
    titulo: (body.titulo !== undefined ? body.titulo : existing?.titulo || '').trim(),
    grupo: body.grupo !== undefined ? body.grupo.trim() : existing?.grupo,
    categoria: category(body.categoria, existing),
    idCuenta: body.idCuenta !== undefined ? body.idCuenta : existing?.idCuenta,
    moneda: body.moneda !== undefined ? body.moneda : existing?.moneda,
    montoCentimos: body.monto !== undefined ? cents(body.monto) : existing?.montoCentimos,
    prioridad: body.prioridad !== undefined ? body.prioridad : existing?.prioridad,
    idPropiedad: body.idPropiedad !== undefined ? body.idPropiedad : existing?.idPropiedad,
    emision: body.emision !== undefined ? day(body.emision) : existing?.emision,
    pago: body.pago !== undefined ? day(body.pago) : existing?.pago,
    limite: body.limite !== undefined ? day(body.limite) : existing?.limite,
    recurrencia: recurrence(body, existing),
    archivado: body.archivado !== undefined ? body.archivado || undefined : existing?.archivado,
    pagos: payments(body, existing),
    ...stamp(existing),
  })
}

export function expenseToV2(body, existing) {
  return movementToV2(body, existing, { entidad: 'gasto', skOf: SK.expense })
}

export function incomeToV2(body, existing) {
  const item = movementToV2(body, existing, { entidad: 'ingreso', skOf: SK.income })
  delete item.prioridad
  return item
}

export function loanToV2(body, existing) {
  const id = existing?.id || ulid()
  const tipo = body.tipo || existing?.tipo || loanTypeFromLegacy(body.grupo, body.categoria)
  const known = LOAN_TYPES[tipo] || LOAN_TYPES.personal
  const base = movementToV2({ ...body, idPropiedad: body.idPropiedad }, existing, { entidad: 'deuda', skOf: SK.loan })
  const auto = body.autoPago !== undefined ? body.autoPago : existing?.autoPago !== false
  return clean({
    ...base,
    sk: SK.loan(id),
    id,
    entidad: 'deuda',
    titulo: (body.titulo !== undefined ? body.titulo : existing?.titulo || known.label).trim() || known.label,
    grupo: undefined,
    tipo,
    categoria: undefined,
    prioridad: undefined,
    montoCentimos: undefined,
    cuotaCentimos: body.monto !== undefined ? cents(body.monto) : existing?.cuotaCentimos,
    montoOriginalCentimos: body.montoOriginal !== undefined ? cents(body.montoOriginal) : existing?.montoOriginalCentimos,
    tasaAnual: body.tasaAnual !== undefined ? body.tasaAnual : (existing?.tasaAnual ?? 0),
    cuotas: body.cuotas !== undefined ? body.cuotas : existing?.cuotas,
    desde: body.desde !== undefined ? day(body.desde) : existing?.desde,
    acreedor: body.acreedor !== undefined ? body.acreedor : existing?.acreedor,
    seguro: body.seguro !== undefined ? body.seguro : existing?.seguro,
    canceladoEl: body.canceladoEl !== undefined ? day(body.canceladoEl) : existing?.canceladoEl,
    autoPago: auto ? undefined : false,
    ultimaCuota: auto ? undefined : body.ultimaCuota !== undefined ? day(body.ultimaCuota) : existing?.ultimaCuota,
    ...stamp(existing),
  })
}

export function accountToV2(body, existing) {
  const id = existing?.id || ulid()
  const tipo = body.tipo !== undefined ? body.tipo : existing?.tipo
  const card = tipo === 'credito' || body.corte != null || body.pagoDia != null || existing?.tarjeta
  const saldo = body.saldo !== undefined
    ? (body.saldo
      ? {
          CRC: body.saldo.CRC != null ? cents(body.saldo.CRC) ?? 0 : existing?.saldo?.CRC ?? 0,
          USD: body.saldo.USD != null ? cents(body.saldo.USD) ?? 0 : existing?.saldo?.USD ?? 0,
          fecha: day(body.saldo.fecha) || existing?.saldo?.fecha,
        }
      : undefined)
    : existing?.saldo
  return clean({
    sk: SK.account(id),
    entidad: 'cuenta',
    id,
    nombre: (body.nombre !== undefined ? body.nombre : existing?.nombre || '').trim(),
    tipo,
    monedas: body.monedas !== undefined ? body.monedas : existing?.monedas || ['CRC'],
    tarjeta: card
      ? clean({
          red: body.red !== undefined ? body.red : existing?.tarjeta?.red,
          ultimos4: body.ultimos4 !== undefined ? body.ultimos4 : existing?.tarjeta?.ultimos4,
          corte: body.corte !== undefined ? body.corte : existing?.tarjeta?.corte,
          pago: body.pagoDia !== undefined ? body.pagoDia : existing?.tarjeta?.pago,
          limite: body.limiteDia !== undefined ? body.limiteDia : existing?.tarjeta?.limite,
        })
      : undefined,
    saldo,
    color: existing?.color,
    archivada: body.archivada !== undefined ? body.archivada || undefined : existing?.archivada,
    ...stamp(existing),
  })
}

export function slugify(nombre) {
  const slug = String(nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'propiedad'
}

export function propertyToV2(body, existing, takenSlugs = []) {
  const id = existing?.id || ulid()
  let slug = existing?.slug
  if (!slug) {
    const base = slugify(body.nombre)
    slug = base
    let n = 2
    while (takenSlugs.includes(slug)) {
      slug = `${base}-${n}`
      n += 1
    }
  }
  return clean({
    sk: SK.property(id),
    entidad: 'propiedad',
    id,
    slug,
    nombre: (body.nombre !== undefined ? body.nombre : existing?.nombre || '').trim(),
    uso: body.uso !== undefined ? body.uso : existing?.uso,
    ...stamp(existing),
  })
}
