/**
 * Comprueba que el esquema v2 no cambia ningún número:
 * calcula los mismos periodos con los JSON y con los datos convertidos a v2 (en memoria) y compara.
 *
 *   node backend/scripts/verify-v2.js            → compara 12 meses desde julio 2026
 *   node backend/scripts/verify-v2.js --report   → muestra además el reporte de migración
 */
import { setRepoForTests } from '../src/repo/index.js'
import { createJsonRepo, readLegacyBundle } from '../src/repo/jsonRepo.js'
import { createMemoryRepo } from '../src/repo/memoryRepo.js'
import { legacyToV2 } from '../src/schema/v2.js'
import { getFinancePeriod } from '../src/services/financeComputeService.js'
import { getSalaryProfile, getUserProfile } from '../src/services/financeService.js'

// Diferencias aceptadas a propósito (ver docs del plan): ids nuevos, campos que ya no se guardan,
// y el texto de cuenta normalizado ("Millas colones" → "Millas Colones").
const IGNORE = new Set(['id', 'idCuenta', 'porcentaje_interes_adelanto_cuota', '_originalIndex'])
const normCuenta = (s) => String(s || '').replace(/ colones$/i, ' Colones')

function normalize(value, key) {
  if (Array.isArray(value)) return value.map((v) => normalize(v))
  if (value && typeof value === 'object') {
    const out = {}
    for (const k of Object.keys(value).sort()) {
      if (IGNORE.has(k)) continue
      out[k] = normalize(value[k], k)
    }
    return out
  }
  if (key === 'cuenta') return normCuenta(value)
  return value
}

function diff(a, b, path = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return []
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...keys].flatMap((k) => diff(a[k], b[k], `${path}.${k}`))
  }
  return [`${path}: json=${JSON.stringify(a)} v2=${JSON.stringify(b)}`]
}

const legacy = readLegacyBundle()
const { items, report } = legacyToV2(legacy)
if (process.argv.includes('--report')) {
  console.log(`Reporte de migración (${report.length}):`)
  for (const line of report) console.log('  -', line)
}

const memory = createMemoryRepo()
memory.putItems('local', items)

let problems = 0
const months = Array.from({ length: 12 }, (_, i) => ({ year: 2026 + Math.floor((6 + i) / 12), month: ((6 + i) % 12) + 1 }))
for (const { year, month } of months) {
  const q = { granularity: 'month', year: String(year), month: String(month), includeSalary: 'true' }
  setRepoForTests(createJsonRepo())
  const a = normalize(await getFinancePeriod(q, 'local'))
  setRepoForTests(memory)
  const b = normalize(await getFinancePeriod(q, 'local'))
  const d = diff(a, b)
  problems += d.length
  console.log(`${year}-${String(month).padStart(2, '0')}: ${d.length ? `${d.length} diferencias` : 'igual'}`)
  for (const line of d.slice(0, 8)) console.log('   ', line)
}

setRepoForTests(createJsonRepo())
const salA = await getSalaryProfile('local')
const meA = await getUserProfile('local')
setRepoForTests(memory)
const salB = await getSalaryProfile('local')
const meB = await getUserProfile('local')
const extra = [...diff(normalize(salA), normalize(salB), 'salario'), ...diff(meA, meB, 'perfil')]
problems += extra.length
for (const line of extra) console.log('   ', line)

console.log(`\n${items.length} ítems v2 · ${problems ? `${problems} diferencias` : 'todo igual'}`)
process.exit(problems ? 1 : 0)
