/**
 * Slim finance snapshot for Orka Assistant tool results.
 *
 * Shape:
 *   consulta  — period + optional grupo/recurrencia
 *   datos     — flujo, lists, balances for that window
 *   catalogo  — grupos + plantillas outside the window
 *   vistas    — optional slices matching grupo/recurrencia
 */

import { toMoney, addMoney } from './money.js'

function text(value) {
  const s = String(value || '').trim()
  return s || null
}

function itemTitle(item) {
  return text(item?.nota) || text(item?.label) || text(item?.categoria) || 'Sin nombre'
}

function itemGroup(item) {
  return text(item?.label)
}

function recurrenceMeta(item) {
  const raw = Number(item?.intervalo_recurrencia)
  const intervalo = Number.isFinite(raw) && raw > 0 ? raw : 1
  const frecuencia = text(item?.frecuencia_recurrencia) || 'mensual'
  return {
    recurrente: Boolean(item?.es_recurrente),
    frecuencia,
    intervalo,
  }
}

function baseItemFields(item) {
  const rec = recurrenceMeta(item)
  return {
    titulo: itemTitle(item),
    grupo: itemGroup(item),
    monto: toMoney(item.monto),
    moneda: text(item.tipo_moneda),
    monto_crc: toMoney(item.monto_crc),
    categoria: text(item.categoria),
    cuenta: text(item.cuenta),
    fecha: text(item.fecha_pago) || text(item.fecha_emision),
    ...rec,
  }
}

function mapExpense(item) {
  const mapped = {
    ...baseItemFields(item),
    prioridad: text(item.prioridad),
  }
  if (item.dias_laborales_count != null) {
    mapped.dias_laborales = Number(item.dias_laborales_count)
    mapped.monto_dia = toMoney(item.monto_dia)
  }
  return mapped
}

function mapIncome(item) {
  return baseItemFields(item)
}

function mapLoan(item) {
  const base = baseItemFields(item)
  return {
    titulo: base.titulo,
    grupo: base.grupo,
    cuota: toMoney(item.cuota ?? item.monto),
    moneda: base.moneda,
    monto_crc: base.monto_crc,
    categoria: base.categoria,
    origen: text(item.origen),
    fecha: base.fecha,
    recurrente: base.recurrente,
    frecuencia: base.frecuencia,
    intervalo: base.intervalo,
  }
}

/** Cadencia distinta de mensual × 1. */
function isNonDefaultRecurrence(item) {
  const rec = item.frecuencia != null ? item : recurrenceMeta(item)
  const recurrente = item.recurrente ?? item.es_recurrente
  if (!recurrente && !rec.recurrente) return false
  const frecuencia = rec.frecuencia || text(item.frecuencia_recurrencia) || 'mensual'
  const intervalo = Number(rec.intervalo ?? item.intervalo_recurrencia) || 1
  return !(frecuencia === 'mensual' && intervalo === 1)
}

function mapRecurringTemplate(item) {
  if (!isNonDefaultRecurrence(item)) return null
  const rec = recurrenceMeta(item)
  return {
    titulo: itemTitle(item),
    grupo: itemGroup(item),
    monto: toMoney(item.monto),
    moneda: text(item.tipo_moneda),
    categoria: text(item.categoria),
    frecuencia: rec.frecuencia,
    intervalo: rec.intervalo,
    ancla: text(item.fecha_pago) || text(item.fecha_emision),
  }
}

/** @param {object} ask — { frecuencia, intervalo? } from tool args */
function itemMatchesRecurrence(item, ask) {
  if (!ask) return false
  if (item.recurrente === false) return false

  const frecuencia = item.frecuencia || 'mensual'
  const intervalo = Number(item.intervalo) || 1

  if (ask.frecuencia === 'no_mensual_default') {
    return isNonDefaultRecurrence({
      es_recurrente: true,
      frecuencia_recurrencia: frecuencia,
      intervalo_recurrencia: intervalo,
    })
  }

  if (ask.frecuencia && ask.frecuencia !== frecuencia) return false
  if (ask.intervalo != null && Number(ask.intervalo) !== intervalo) return false
  return true
}

function mapBalances(balanceByCurrency) {
  return Object.fromEntries(
    Object.entries(balanceByCurrency || {}).map(([code, entry]) => [
      code,
      {
        total: toMoney(entry.total),
        ingresos: toMoney(entry.breakdown?.income),
        gastos: toMoney(entry.breakdown?.expense),
        prestamos: toMoney(entry.breakdown?.loan),
      },
    ]),
  )
}

function mapFx(fx) {
  if (!fx) return null
  return {
    par: 'USD/CRC',
    compra: toMoney(fx.compra),
    venta: toMoney(fx.venta),
    usarParaConversion: 'venta',
    fecha: fx.fecha || null,
    fuente: fx.source || fx.provider || 'BCCR',
    consultadoEn: fx.fetchedAt || null,
  }
}

function sameGroup(a, b) {
  const norm = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  return norm(a) === norm(b)
}

export function collectGroups(bundle) {
  const groups = new Set()
  for (const list of [bundle?.expenses, bundle?.income, bundle?.loans]) {
    for (const item of list || []) {
      const group = itemGroup(item)
      if (group) groups.add(group)
    }
  }
  return [...groups].sort((a, b) => a.localeCompare(b, 'es'))
}

export function collectRecurringTemplates(bundle) {
  return (bundle?.expenses || []).map(mapRecurringTemplate).filter(Boolean)
}

/**
 * @param {object} period — getFinancePeriod result
 * @param {object} meta — { fuente, etiqueta, grupo?, recurrencia?, grupos, plantillasRecurrentes }
 */
export function buildAiContextSnapshot(period, meta = {}) {
  const {
    fuente = 'herramienta',
    etiqueta = null,
    grupo = null,
    recurrencia = null,
    grupos = [],
    plantillasRecurrentes = [],
  } = meta

  const gastos = (period.expenses || []).map(mapExpense)
  const ingresos = (period.income || []).map(mapIncome)
  const prestamos = (period.loans || []).map(mapLoan)
  const counts = {
    gastos: gastos.length,
    ingresos: ingresos.length,
    prestamos: prestamos.length,
  }

  const combined = period.balanceCombinedCrc
  const ingresosCrc = toMoney(combined?.breakdown?.income)
  const gastosCrc = toMoney(combined?.breakdown?.expense)
  const prestamosCrc = toMoney(combined?.breakdown?.loan)
  const salidasCrc =
    combined == null ? null : addMoney(gastosCrc || 0, prestamosCrc || 0)

  const consulta = {
    periodo: {
      etiqueta: etiqueta || null,
      fuente,
      filtro: period.filter,
    },
  }
  if (grupo) consulta.grupo = grupo
  if (recurrencia) consulta.recurrencia = recurrencia

  const snapshot = {
    consulta,
    datos: {
      hayDatos: counts.gastos + counts.ingresos + counts.prestamos > 0,
      counts,
      flujo: {
        moneda: 'CRC',
        ingresos: ingresosCrc,
        gastos: gastosCrc,
        prestamos: prestamosCrc,
        salidas: salidasCrc,
        neto: toMoney(combined?.total),
      },
      tipoCambioUsdCrc: mapFx(period.fx),
      balances: mapBalances(period.balanceByCurrency),
      gastos,
      ingresos,
      prestamos,
    },
    catalogo: {
      grupos,
      plantillasRecurrentes,
    },
  }

  const vistas = {}
  if (grupo) {
    vistas.gastosDelGrupo = gastos.filter((item) => sameGroup(item.grupo, grupo))
  }
  if (recurrencia) {
    vistas.gastosRecurrentes = gastos.filter((item) =>
      itemMatchesRecurrence(item, recurrencia),
    )
    vistas.plantillasRecurrentes = plantillasRecurrentes.filter((item) =>
      itemMatchesRecurrence({ ...item, recurrente: true }, recurrencia),
    )
  }
  if (Object.keys(vistas).length) snapshot.vistas = vistas

  return snapshot
}
