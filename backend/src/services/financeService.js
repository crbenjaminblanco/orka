/**
 * Datos de finanzas por usuario. Lee y escribe a través del repositorio (JSON o DynamoDB),
 * así las rutas y el cálculo no saben de dónde vienen los datos.
 */
import { getRepo } from '../repo/index.js'
import { enrichLoans } from '../lib/loanCompute.js'
import { buildSalaryBreakdown, calculateSalary, DEFAULT_SALARY_INPUTS } from '../lib/salary.js'

const SALARY_INPUT_KEYS = Object.keys(DEFAULT_SALARY_INPUTS)

function pickSalaryInputs(raw = {}) {
  const inputs = {}
  for (const key of SALARY_INPUT_KEYS) {
    if (raw?.[key] !== undefined) inputs[key] = raw[key]
  }
  return inputs
}

function withBreakdown(inputs) {
  return { ...inputs, ...buildSalaryBreakdown(calculateSalary(inputs)) }
}

/** Todo lo del usuario en la forma que usa el cálculo. */
export async function getFinanceBundle(userId) {
  const repo = await getRepo()
  const data = await repo.loadUser(userId)
  return {
    accounts: data.accounts,
    expenses: data.expenses,
    income: data.income,
    loans: enrichLoans(data.loans),
    propiedades: data.propiedades,
  }
}

/** Entradas del salario + desglose calculado (el desglose ya no se guarda). */
export async function getSalaryProfile(userId) {
  const repo = await getRepo()
  const { salary } = await repo.loadUser(userId)
  return withBreakdown({ ...DEFAULT_SALARY_INPUTS, ...pickSalaryInputs(salary || {}) })
}

export async function saveSalaryProfile(userId, input) {
  const repo = await getRepo()
  const inputs = { ...DEFAULT_SALARY_INPUTS, ...pickSalaryInputs(input) }
  await repo.saveSalary(userId, inputs)
  return withBreakdown(inputs)
}

/** Perfil para el saludo (nombre, etc.). */
export async function getUserProfile(userId) {
  const repo = await getRepo()
  const { profile } = await repo.loadUser(userId)
  return { nombre: String(profile?.nombre || '').trim() }
}

export async function getDataStatus() {
  const repo = await getRepo()
  return repo.status()
}

/** Cambia cuando cambia cualquier dato del usuario; la app la consulta para refrescar. */
export async function getDataRevision(userId) {
  const repo = await getRepo()
  const { revision } = await repo.loadUser(userId)
  return revision
}
