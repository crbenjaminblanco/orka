/**
 * Esquema v2 de Orka (lo que se guarda en DynamoDB) y su conversión con la forma vieja de los JSON.
 *
 * - `legacyToV2(bundle)`: migración. Asigna ULID, enlaza cuentas y propiedades por id,
 *   pasa montos a céntimos, fechas a YYYY-MM-DD, categorías al catálogo y junta la recurrencia
 *   en un objeto. Devuelve los ítems y un reporte de lo que no pudo clasificar.
 * - `v2ToLegacy(items)`: lectura. Devuelve exactamente la forma que esperan el cálculo
 *   (recurring, loanCompute, salary) y la app, así esa lógica no cambia.
 *
 * Cada ítem tiene `sk` (clave de orden en la tabla) y `entidad`. La partición (`pk`) la pone el repositorio.
 */
import { ulid } from './ids.js'
import { categoryIdFromLegacy, legacyFromCategoryId, LOAN_TYPES, loanTypeFromLegacy } from './catalog.js'
import { matchAccountByCuenta } from '../lib/accounts.js'

export const SCHEMA_VERSION = 2

export const SK = {
  profile: 'PROFILE',
  salary: 'SALARY',
  account: (id) => `ACCOUNT#${id}`,
  property: (id) => `PROPERTY#${id}`,
  expense: (id) => `EXPENSE#${id}`,
  income: (id) => `INCOME#${id}`,
  loan: (id) => `LOAN#${id}`,
}

// ——— Utilidades ———

const toCents = (n) => (n == null || n === '' ? null : Math.round(Number(n) * 100))
const fromCents = (c) => (c == null ? null : c / 100)
/** '2026-07-01T00:00:00' → '2026-07-01'. Conserva null. */
const toDay = (s) => (s ? String(s).slice(0, 10) : null)
/** '2026-07-01' → '2026-07-01T00:00:00' (forma vieja de las fechas de movimiento). */
const toStamp = (d) => (d ? `${d}T00:00:00` : null)
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))
const currencyWord = (moneda) => (moneda === 'CRC' ? 'Colones' : moneda)

const MOVEMENT_KEYS = new Set([
  'cuenta', 'tipo_moneda', 'monto', 'categoria', 'fecha_emision', 'fecha_pago', 'fecha_limite', 'label', 'nota',
  'propiedad', 'prioridad', 'es_recurrente', 'frecuencia_recurrencia', 'intervalo_recurrencia', 'activo',
  'fecha_inicio', 'dias_pago', 'pago_unico', 'cuotas_totales', 'dias_laborales', 'monto_dia',
])
const LOAN_KEYS = new Set([
  ...MOVEMENT_KEYS, 'origen', 'monto_seguro', 'porcentaje_interes_anual', 'porcentaje_interes_adelanto_cuota',
  'auto_pago', 'fecha_ultima_cuota', 'monto_credito', 'fecha_cancelacion',
])
/** Campos que se dejan de guardar a propósito (siempre iguales o calculados por el API). */
const DROPPED = new Set(['porcentaje_interes_adelanto_cuota'])

function extraFields(row, known, report, where) {
  const extra = {}
  for (const [k, v] of Object.entries(row)) {
    if (known.has(k) || DROPPED.has(k)) continue
    extra[k] = v
    report.push(`${where}: campo sin mapear "${k}" (se conserva tal cual)`)
  }
  return Object.keys(extra).length ? extra : undefined
}

function recurrenceFromLegacy(row) {
  if (!row.es_recurrente) return null
  return clean({
    frecuencia: row.frecuencia_recurrencia || 'mensual',
    cada: row.intervalo_recurrencia ?? undefined,
    dias: row.dias_pago ?? undefined,
    agrupar: row.pago_unico ?? undefined,
    diasLaborales: row.dias_laborales ?? undefined,
    montoDiaCentimos: row.monto_dia != null ? toCents(row.monto_dia) : undefined,
  })
}

function recurrenceToLegacy(rec) {
  if (!rec) return { es_recurrente: false }
  return clean({
    es_recurrente: true,
    frecuencia_recurrencia: rec.frecuencia,
    intervalo_recurrencia: rec.cada,
    dias_pago: rec.dias,
    pago_unico: rec.agrupar,
    dias_laborales: rec.diasLaborales,
    monto_dia: rec.montoDiaCentimos != null ? fromCents(rec.montoDiaCentimos) : undefined,
  })
}

// ——— Migración: forma vieja → v2 ———

export function legacyToV2(bundle) {
  const report = []
  const items = []
  const now = new Date().toISOString()

  // Perfil y salario
  items.push({ sk: SK.profile, entidad: 'perfil', nombre: String(bundle.usuario?.nombre || '').trim(), monedaBase: 'CRC', idioma: 'es', creado: now, actualizado: now })
  if (bundle.salary) {
    const s = bundle.salary
    items.push(
      clean({
        sk: SK.salary,
        entidad: 'salario',
        salarioAnual: s.annualBaseSalary,
        extra: s.extraAmount,
        horasExtra: s.overtime,
        bono: s.bonus,
        mesesAguinaldo: s.aguinaldoMonthsWorked,
        tasaCaja: s.cajaRate,
        tasaPrimeraQuincena: s.firstFortnightRate,
        creditoFiscal: s.taxCredit,
        diaPrimeraQuincena: s.firstFortnightPayDay,
        diaSegundaQuincena: s.secondFortnightPayDay,
        creado: now,
        actualizado: now,
      }),
    )
  }

  // Cuentas
  const accounts = (bundle.accounts || []).map((a) => ({ legacy: a, id: ulid() }))
  for (const { legacy: a, id } of accounts) {
    const card = a.tipo === 'credito' || a.fecha_corte != null || a.tarjeta
    items.push(
      clean({
        sk: SK.account(id),
        entidad: 'cuenta',
        id,
        nombre: a.nombre,
        tipo: a.tipo,
        monedas: a.monedas || ['CRC'],
        tarjeta: card
          ? clean({ red: a.tarjeta?.red, ultimos4: a.tarjeta?.ultimos4, corte: a.fecha_corte ?? null, pago: a.fecha_pago ?? null, limite: a.fecha_limite ?? null })
          : undefined,
        saldo: a.saldo_actual ? { CRC: toCents(a.saldo_actual.CRC), USD: toCents(a.saldo_actual.USD), fecha: a.saldo_actual.fecha } : undefined,
        color: a.color,
        archivada: a.activo === false ? true : undefined,
        creado: now,
        actualizado: now,
      }),
    )
  }
  const legacyAccounts = accounts.map((x) => x.legacy)
  const accountId = (cuenta, where) => {
    const match = matchAccountByCuenta(cuenta, legacyAccounts)
    if (!match) {
      report.push(`${where}: no encontré la cuenta "${cuenta}"`)
      return null
    }
    return accounts.find((x) => x.legacy === match).id
  }

  // Propiedades: el slug viejo (`fuerteventura`) se guarda aparte; la app todavía lo usa como clave.
  const properties = new Map()
  for (const p of bundle.propiedades || []) {
    const id = ulid()
    properties.set(p.id, id)
    items.push(clean({ sk: SK.property(id), entidad: 'propiedad', id, slug: p.id, nombre: p.nombre, uso: p.uso, creado: now, actualizado: now }))
  }
  const propertyId = (slug, where) => {
    if (!slug) return undefined
    if (!properties.has(slug)) report.push(`${where}: no encontré la propiedad "${slug}"`)
    return properties.get(slug)
  }

  const movement = (row, tipo, where) => {
    const id = ulid()
    const categoria = categoryIdFromLegacy(row.categoria)
    if (row.categoria && !categoria) report.push(`${where}: categoría "${row.categoria}" fuera del catálogo (se guarda como texto)`)
    const grupo = String(row.label || '').trim()
    const nota = String(row.nota || '').trim()
    return clean({
      id,
      entidad: tipo,
      titulo: nota || grupo || row.categoria || 'Sin nombre',
      grupo: grupo || undefined,
      categoria: categoria ?? row.categoria ?? undefined,
      idCuenta: accountId(row.cuenta, where),
      moneda: row.tipo_moneda,
      montoCentimos: toCents(row.monto),
      prioridad: row.prioridad,
      idPropiedad: propertyId(row.propiedad, where),
      emision: toDay(row.fecha_emision),
      pago: toDay(row.fecha_pago),
      limite: toDay(row.fecha_limite),
      desde: toDay(row.fecha_inicio) ?? undefined,
      cuotas: row.cuotas_totales,
      recurrencia: recurrenceFromLegacy(row),
      archivado: row.activo === false ? true : undefined,
      creado: now,
      actualizado: now,
    })
  }

  ;(bundle.expenses || []).forEach((row, i) => {
    const where = `gastos[${i}]`
    const item = movement(row, 'gasto', where)
    extraFields(row, MOVEMENT_KEYS, report, where)
    items.push({ sk: SK.expense(item.id), ...item })
  })
  ;(bundle.income || []).forEach((row, i) => {
    const where = `ingresos[${i}]`
    const item = movement(row, 'ingreso', where)
    extraFields(row, MOVEMENT_KEYS, report, where)
    items.push({ sk: SK.income(item.id), ...item })
  })
  ;(bundle.loans || []).forEach((row, i) => {
    const where = `prestamos[${i}]`
    const base = movement(row, 'deuda', where)
    const tipo = loanTypeFromLegacy(row.label, row.categoria)
    if (row.categoria !== LOAN_TYPES[tipo].categoria) report.push(`${where}: categoría "${row.categoria}" no coincide con el tipo ${tipo} (se conserva)`)
    const autoPago = row.auto_pago !== false
    items.push(
      clean({
        sk: SK.loan(base.id),
        ...base,
        // En deudas el título es la nota (comercio, operación); el tipo reemplaza a `label`.
        titulo: String(row.nota || '').trim() || LOAN_TYPES[tipo].label,
        grupo: undefined,
        tipo,
        categoria: row.categoria !== LOAN_TYPES[tipo].categoria ? row.categoria : undefined,
        acreedor: row.origen,
        cuotaCentimos: base.montoCentimos,
        montoCentimos: undefined,
        montoOriginalCentimos: toCents(row.monto_credito),
        tasaAnual: row.porcentaje_interes_anual ?? 0,
        canceladoEl: row.fecha_cancelacion ?? undefined,
        seguro: row.monto_seguro ?? null,
        autoPago: autoPago ? undefined : false,
        // Con pago automático el API calcula la última cuota; solo se guarda cuando es manual.
        ultimaCuota: autoPago ? undefined : row.fecha_ultima_cuota,
      }),
    )
    extraFields(row, LOAN_KEYS, report, where)
  })

  return { items, report }
}

// ——— Lectura: v2 → forma vieja ———

export function v2ToLegacy(items) {
  const by = (entidad) => items.filter((it) => it.entidad === entidad).sort((a, b) => (a.sk < b.sk ? -1 : a.sk > b.sk ? 1 : 0))
  const accountsV2 = by('cuenta')
  const propertiesV2 = by('propiedad')
  const accountById = new Map(accountsV2.map((a) => [a.id, a]))
  const slugById = new Map(propertiesV2.map((p) => [p.id, p.slug || p.id]))

  const accounts = accountsV2.map((a) =>
    clean({
      id: a.id,
      nombre: a.nombre,
      tipo: a.tipo,
      fecha_corte: a.tarjeta?.corte ?? null,
      fecha_pago: a.tarjeta?.pago ?? null,
      fecha_limite: a.tarjeta?.limite ?? null,
      monedas: a.monedas,
      tarjeta: a.tarjeta?.red || a.tarjeta?.ultimos4 ? clean({ red: a.tarjeta.red, ultimos4: a.tarjeta.ultimos4 }) : undefined,
      saldo_actual: a.saldo ? { CRC: fromCents(a.saldo.CRC), USD: fromCents(a.saldo.USD), fecha: a.saldo.fecha } : undefined,
      color: a.color,
      activo: !a.archivada,
    }),
  )

  const cuentaText = (m) => {
    const acc = accountById.get(m.idCuenta)
    return acc ? `${acc.nombre} ${currencyWord(m.moneda)}` : ''
  }

  const movement = (m) =>
    clean({
      cuenta: cuentaText(m),
      tipo_moneda: m.moneda,
      monto: fromCents(m.montoCentimos ?? m.cuotaCentimos),
      categoria: legacyFromCategoryId(m.categoria),
      fecha_emision: toStamp(m.emision),
      fecha_pago: toStamp(m.pago),
      fecha_limite: toStamp(m.limite),
      label: m.grupo ?? '',
      // Si el título era solo el respaldo (grupo o categoría), la nota vieja estaba vacía.
      nota: m.titulo === m.grupo || m.titulo === legacyFromCategoryId(m.categoria) ? '' : m.titulo,
      propiedad: m.idPropiedad ? slugById.get(m.idPropiedad) : undefined,
      prioridad: m.prioridad,
      ...recurrenceToLegacy(m.recurrencia),
      fecha_inicio: m.desde ? toStamp(m.desde) : undefined,
      cuotas_totales: m.cuotas,
      activo: !m.archivado,
      // Pagado o pendiente a mano, por día del cobro (`YYYY-MM-DD` → true/false).
      pagos: m.pagos,
      // Ids nuevos: la app los va a usar para editar en lugar de la posición en la lista.
      id: m.id,
      idCuenta: m.idCuenta,
      ...(m.legado || {}),
    })

  const loan = (l) => {
    const type = LOAN_TYPES[l.tipo] || LOAN_TYPES.personal
    return clean({
      ...movement({ ...l, grupo: undefined, categoria: undefined }),
      categoria: l.categoria ?? type.categoria,
      label: type.label,
      nota: l.titulo === type.label ? '' : l.titulo,
      origen: l.acreedor,
      monto_seguro: l.seguro ?? null,
      porcentaje_interes_anual: l.tasaAnual ?? 0,
      auto_pago: l.autoPago !== false,
      fecha_ultima_cuota: l.autoPago === false ? l.ultimaCuota : undefined,
      monto_credito: fromCents(l.montoOriginalCentimos),
      fecha_cancelacion: l.canceladoEl,
    })
  }

  const salaryV2 = items.find((it) => it.entidad === 'salario')
  const profile = items.find((it) => it.entidad === 'perfil')

  return {
    accounts,
    expenses: by('gasto').map(movement),
    income: by('ingreso').map(movement),
    loans: by('deuda').map(loan),
    propiedades: propertiesV2.map((p) => clean({ id: p.slug || p.id, nombre: p.nombre, uso: p.uso })),
    salary: salaryV2
      ? clean({
          annualBaseSalary: salaryV2.salarioAnual,
          extraAmount: salaryV2.extra,
          overtime: salaryV2.horasExtra,
          bonus: salaryV2.bono,
          aguinaldoMonthsWorked: salaryV2.mesesAguinaldo,
          cajaRate: salaryV2.tasaCaja,
          firstFortnightRate: salaryV2.tasaPrimeraQuincena,
          taxCredit: salaryV2.creditoFiscal,
          firstFortnightPayDay: salaryV2.diaPrimeraQuincena,
          secondFortnightPayDay: salaryV2.diaSegundaQuincena,
        })
      : null,
    profile: { nombre: profile?.nombre || '', ...(profile?.foto ? { foto: profile.foto } : {}) },
    revision: items.reduce((max, it) => (it.actualizado && it.actualizado > max ? it.actualizado : max), '') + `:${items.length}`,
  }
}

/** Entradas de salario (forma de la API) → ítem v2. */
export function salaryToV2(inputs) {
  return clean({
    sk: SK.salary,
    entidad: 'salario',
    salarioAnual: inputs.annualBaseSalary,
    extra: inputs.extraAmount,
    horasExtra: inputs.overtime,
    bono: inputs.bonus,
    mesesAguinaldo: inputs.aguinaldoMonthsWorked,
    tasaCaja: inputs.cajaRate,
    tasaPrimeraQuincena: inputs.firstFortnightRate,
    creditoFiscal: inputs.taxCredit,
    diaPrimeraQuincena: inputs.firstFortnightPayDay,
    diaSegundaQuincena: inputs.secondFortnightPayDay,
    creado: inputs.creado,
    actualizado: new Date().toISOString(),
  })
}
