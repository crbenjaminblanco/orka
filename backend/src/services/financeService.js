import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { env } from '../config/env.js'
import { enrichLoans } from '../lib/loanCompute.js'
import {
  buildSalaryBreakdown,
  calculateSalary,
  DEFAULT_SALARY_INPUTS,
} from '../lib/salary.js'

function readJson(filename) {
  const filePath = join(env.DATA_DIR, filename)
  const raw = readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')
  return JSON.parse(raw)
}

function writeJson(filename, data) {
  const filePath = join(env.DATA_DIR, filename)
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

export function getFinanceBundle() {
  return {
    accounts: readJson('cuentas.json'),
    expenses: readJson('gastos.json'),
    income: readJson('ingresos.json'),
    loans: enrichLoans(readJson('prestamos.json')),
    propiedades: readPropiedades(),
  }
}

function readPropiedades() {
  const filePath = join(env.DATA_DIR, 'propiedades.json')
  if (!existsSync(filePath)) return []
  const list = readJson('propiedades.json')
  return Array.isArray(list) ? list : []
}

const SALARY_INPUT_KEYS = Object.keys(DEFAULT_SALARY_INPUTS)

const DEFAULT_SALARY = { ...DEFAULT_SALARY_INPUTS }

function pickSalaryInputs(raw = {}) {
  const inputs = {}
  for (const key of SALARY_INPUT_KEYS) {
    if (raw[key] !== undefined) inputs[key] = raw[key]
  }
  return inputs
}

export function getSalaryProfile() {
  const filePath = join(env.DATA_DIR, 'salary.json')
  if (!existsSync(filePath)) {
    const breakdown = buildSalaryBreakdown(calculateSalary(DEFAULT_SALARY))
    return { ...DEFAULT_SALARY, ...breakdown }
  }
  const stored = readJson('salary.json')
  const inputs = { ...DEFAULT_SALARY, ...pickSalaryInputs(stored) }
  const breakdown = buildSalaryBreakdown(calculateSalary(inputs))
  return {
    ...inputs,
    ...breakdown,
  }
}

export function saveSalaryProfile(input) {
  const inputs = { ...DEFAULT_SALARY, ...pickSalaryInputs(input) }
  const breakdown = buildSalaryBreakdown(calculateSalary(inputs))
  const profile = {
    ...inputs,
    ...breakdown,
  }
  writeJson('salary.json', profile)
  return profile
}

const DEFAULT_USER = {
  nombre: '',
}

/** App user profile (`usuario.json`) — greeting name, etc. */
export function getUserProfile() {
  const filePath = join(env.DATA_DIR, 'usuario.json')
  if (!existsSync(filePath)) return { ...DEFAULT_USER }
  const data = readJson('usuario.json')
  return {
    ...DEFAULT_USER,
    ...data,
    nombre: String(data?.nombre || '').trim(),
  }
}

export function getDataStatus() {
  const required = ['cuentas.json', 'gastos.json', 'ingresos.json', 'prestamos.json']
  const missing = required.filter((file) => !existsSync(join(env.DATA_DIR, file)))
  return { ok: missing.length === 0, missing, dataDir: env.DATA_DIR }
}

const REVISION_FILES = [
  'cuentas.json',
  'gastos.json',
  'ingresos.json',
  'prestamos.json',
  'propiedades.json',
  'salary.json',
]

export function getDataRevision() {
  return REVISION_FILES.map((file) => {
    const filePath = join(env.DATA_DIR, file)
    if (!existsSync(filePath)) return `${file}:0`
    const { mtimeMs, size } = statSync(filePath)
    return `${file}:${mtimeMs}:${size}`
  }).join('|')
}
