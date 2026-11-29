/**
 * Gemini tool declarations + executors for Orka finance.
 */

import { z } from 'zod'
import { describePeriodFilter, normalizeFilter } from './dateFilter.js'
import {
  buildAiContextSnapshot,
  collectGroups,
  collectRecurringTemplates,
} from './aiContext.js'
import { getFinanceBundle } from '../services/financeService.js'
import { getFinancePeriod } from '../services/financeComputeService.js'

const GRANULARITIES = ['day', 'week', 'month', 'quarter', 'year', 'all']
const FRECUENCIAS = [
  'mensual',
  'anual',
  'quincenal',
  'semanal',
  'diario',
  'no_mensual_default',
]

const periodKeys = [
  'year',
  'month',
  'day',
  'week',
  'weekYear',
  'quarter',
  'fromYear',
  'intervalo',
]

const consultarFinanzasArgsSchema = z.object({
  granularity: z.enum(GRANULARITIES).default('month'),
  year: z.number().int().optional(),
  month: z.number().int().min(1).max(12).optional(),
  day: z.number().int().min(1).max(31).optional(),
  week: z.number().int().min(1).max(53).optional(),
  weekYear: z.number().int().optional(),
  quarter: z.number().int().min(1).max(4).optional(),
  fromYear: z.number().int().optional(),
  grupo: z.string().trim().min(1).max(80).optional().nullable(),
  frecuencia: z.enum(FRECUENCIAS).optional().nullable(),
  intervalo: z.number().int().min(1).max(24).optional().nullable(),
})

const TOOL_DECLARATIONS = [
  {
    name: 'consultar_finanzas',
    description:
      'Carga gastos, ingresos, préstamos y flujo de un periodo. ' +
      'Elegí granularity/year/month (u otras claves) según la pregunta. ' +
      'Si el usuario no indica rango, usá el periodo sugerido de la UI. ' +
      'Opcional: grupo (label Ella/Fuerteventura/…) y frecuencia+intervalo para cadencias ' +
      '(mensual+3 = cada 3 meses; anual; quincenal; semanal). ' +
      'Incluye catalogo.plantillasRecurrentes aunque no caigan en el periodo.',
    parameters: {
      type: 'object',
      properties: {
        granularity: {
          type: 'string',
          enum: GRANULARITIES,
          description: 'Ventana: day|week|month|quarter|year|all',
        },
        year: { type: 'integer', description: 'Año (ej. 2026)' },
        month: { type: 'integer', description: 'Mes 1-12' },
        day: { type: 'integer', description: 'Día 1-31' },
        week: { type: 'integer', description: 'Semana ISO 1-53' },
        weekYear: { type: 'integer', description: 'Año ISO de la semana' },
        quarter: { type: 'integer', description: 'Trimestre 1-4' },
        fromYear: {
          type: 'integer',
          description: 'Solo con granularity=all: año piso del historial',
        },
        grupo: {
          type: 'string',
          description: 'Filtrar por label/grupo (Ella, Fuerteventura, Zarcero…)',
        },
        frecuencia: {
          type: 'string',
          enum: FRECUENCIAS,
          description:
            'Cadencia pedida. no_mensual_default = cualquier recurrencia ≠ mensual×1',
        },
        intervalo: {
          type: 'integer',
          description: 'Intervalo de la frecuencia (3 con mensual = cada 3 meses)',
        },
      },
      required: ['granularity'],
    },
  },
  {
    name: 'listar_catalogo',
    description:
      'Lista grupos (labels) y plantillas de gastos con cadencia especial ' +
      '(trimestral, anual, quincenal…). Útil si el periodo no tiene cobros pero ' +
      'necesitás saber qué existe y en qué ancla cae.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
]

function coerceToolArgs(raw) {
  const src = raw && typeof raw === 'object' ? { ...raw } : {}
  for (const key of periodKeys) {
    if (src[key] != null && src[key] !== '') src[key] = Number(src[key])
  }
  if (src.grupo === '') src.grupo = null
  if (src.frecuencia === '') src.frecuencia = null
  return src
}

function buildRecurrencia(args) {
  if (!args.frecuencia && args.intervalo == null) return null
  const frecuencia = args.frecuencia || 'mensual'
  return {
    frecuencia,
    intervalo: args.intervalo ?? 1,
    unidad: frecuencia === 'anual' || frecuencia === 'mensual' ? 'meses' : 'dias',
  }
}

async function consultarFinanzas(rawArgs, { locale = 'es', userId } = {}) {
  const args = consultarFinanzasArgsSchema.parse(coerceToolArgs(rawArgs))
  const filter = normalizeFilter({
    granularity: args.granularity,
    year: args.year,
    month: args.month,
    day: args.day,
    week: args.week,
    weekYear: args.weekYear,
    quarter: args.quarter,
    fromYear: args.fromYear,
  })

  const bundle = await getFinanceBundle(userId)
  const period = await getFinancePeriod(
    {
      ...filter,
      includeSalary: 'true',
    },
    userId,
  )

  return buildAiContextSnapshot(period, {
    fuente: 'herramienta',
    etiqueta: describePeriodFilter(filter, locale),
    grupo: args.grupo || null,
    recurrencia: buildRecurrencia(args),
    grupos: collectGroups(bundle),
    plantillasRecurrentes: collectRecurringTemplates(bundle),
  })
}

async function listarCatalogo({ userId } = {}) {
  const bundle = await getFinanceBundle(userId)
  return {
    grupos: collectGroups(bundle),
    plantillasRecurrentes: collectRecurringTemplates(bundle),
  }
}

/** @returns {Promise<object>} JSON-serializable tool result */
export async function executeAiTool(name, args, meta = {}) {
  switch (name) {
    case 'consultar_finanzas':
      return consultarFinanzas(args, meta)
    case 'listar_catalogo':
      return listarCatalogo(meta)
    default:
      return { error: `Herramienta desconocida: ${name}` }
  }
}

export function getGeminiToolsPayload() {
  return [{ functionDeclarations: TOOL_DECLARATIONS }]
}
