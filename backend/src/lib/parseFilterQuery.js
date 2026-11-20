import { z } from 'zod'
import { getDefaultFilter, normalizeFilter } from './dateFilter.js'

const granularitySchema = z.enum(['day', 'week', 'month', 'quarter', 'year', 'all'])

export const periodFilterQuerySchema = z.object({
  granularity: granularitySchema.optional(),
  year: z.coerce.number().int().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  day: z.coerce.number().int().min(1).max(31).optional(),
  week: z.coerce.number().int().min(1).max(53).optional(),
  weekYear: z.coerce.number().int().optional(),
  quarter: z.coerce.number().int().min(1).max(4).optional(),
  fromYear: z.coerce.number().int().optional(),
  includeSalary: z
    .union([z.literal('true'), z.literal('false'), z.literal('1'), z.literal('0')])
    .optional()
    .transform((v) => v === 'true' || v === '1'),
})

export function parsePeriodFilterQuery(query) {
  const parsed = periodFilterQuerySchema.parse(query)
  const defaults = getDefaultFilter()

  const filter = normalizeFilter({
    ...defaults,
    ...parsed,
    granularity: parsed.granularity ?? defaults.granularity,
  })

  return {
    filter,
    includeSalary: parsed.includeSalary ?? true,
  }
}
