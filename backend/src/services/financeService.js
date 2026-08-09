import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { env } from '../config/env.js'
import { enrichLoans } from '../lib/loanCompute.js'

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
  }
}

const DEFAULT_SALARY = {
  annualBaseSalary: 28_364_479,
  extraAmount: 42_543.97,
  overtime: 0,
  bonus: 0,
  aguinaldoMonthsWorked: 12,
  cajaRate: 0.1067,
  firstFortnightRate: 0.4,
  taxCredit: 4400,
  firstFortnightPayDay: 14,
  secondFortnightPayDay: 28,
}

export function getSalaryProfile() {
  const filePath = join(env.DATA_DIR, 'salary.json')
  if (!existsSync(filePath)) return DEFAULT_SALARY
  return { ...DEFAULT_SALARY, ...readJson('salary.json') }
}

export function saveSalaryProfile(input) {
  const profile = { ...DEFAULT_SALARY, ...input }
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
