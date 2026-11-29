/**
 * Fuente JSON: los archivos de backend/data, como hasta ahora. Un solo usuario:
 * cualquier `userId` ve los mismos datos. Útil para desarrollar sin Docker y como respaldo.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { env } from '../config/env.js'

const FILES = {
  accounts: 'cuentas.json',
  expenses: 'gastos.json',
  income: 'ingresos.json',
  loans: 'prestamos.json',
  propiedades: 'propiedades.json',
  salary: 'salary.json',
  usuario: 'usuario.json',
}
const REQUIRED = ['cuentas.json', 'gastos.json', 'ingresos.json', 'prestamos.json']

function path(file) {
  return join(env.DATA_DIR, file)
}

function readJson(file, fallback) {
  if (!existsSync(path(file))) return fallback
  const raw = readFileSync(path(file), 'utf8').replace(/^\uFEFF/, '')
  return JSON.parse(raw)
}

/** Lo que hay en los archivos, sin tocar (lo usa también el script de migración). */
export function readLegacyBundle() {
  const propiedades = readJson(FILES.propiedades, [])
  return {
    accounts: readJson(FILES.accounts, []),
    expenses: readJson(FILES.expenses, []),
    income: readJson(FILES.income, []),
    loans: readJson(FILES.loans, []),
    propiedades: Array.isArray(propiedades) ? propiedades : [],
    salary: readJson(FILES.salary, null),
    usuario: readJson(FILES.usuario, {}),
  }
}

function revision() {
  return Object.values(FILES)
    .map((file) => {
      if (!existsSync(path(file))) return `${file}:0`
      const { mtimeMs, size } = statSync(path(file))
      return `${file}:${mtimeMs}:${size}`
    })
    .join('|')
}

export function createJsonRepo() {
  return {
    source: 'json',
    async loadUser() {
      const b = readLegacyBundle()
      return {
        accounts: b.accounts,
        expenses: b.expenses,
        income: b.income,
        loans: b.loans,
        propiedades: b.propiedades,
        salary: b.salary,
        profile: { nombre: String(b.usuario?.nombre || '').trim() },
        revision: revision(),
      }
    },
    async saveSalary(_userId, inputs) {
      writeFileSync(path(FILES.salary), `${JSON.stringify(inputs, null, 2)}\n`, 'utf8')
    },
    async status() {
      const missing = REQUIRED.filter((file) => !existsSync(path(file)))
      return { ok: missing.length === 0, source: 'json', detail: { dataDir: env.DATA_DIR, missing } }
    },
  }
}
