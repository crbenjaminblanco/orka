/**
 * Repositorio de datos por usuario. Todo el backend pasa por aquí; nadie lee archivos ni tablas directo.
 *
 * Contrato (todas las funciones son async y reciben el id del usuario, el `sub` del token):
 *   loadUser(userId)              → { accounts, expenses, income, loans, propiedades, salary, profile, revision }
 *                                    en la forma vieja que usa el cálculo (ver schema/v2.js)
 *   saveSalary(userId, inputs)    → guarda las entradas del salario (sin el desglose, que se calcula)
 *   status()                      → { ok, source, detail }
 *
 * Fuente según `DATA_SOURCE`:
 *   json   (por defecto) → backend/data/*.json, un solo usuario. Para desarrollo sin Docker.
 *   dynamo               → DynamoDB (local en Docker o en AWS), un ítem por registro y partición por usuario.
 */
import { env } from '../config/env.js'
import { createJsonRepo } from './jsonRepo.js'

let repoPromise = null

export function getRepo() {
  if (!repoPromise) {
    repoPromise =
      env.DATA_SOURCE === 'dynamo'
        ? import('./dynamoRepo.js').then((m) => m.createDynamoRepo())
        : Promise.resolve(createJsonRepo())
  }
  return repoPromise
}

/** Solo para pruebas: usar un repositorio armado a mano (por ejemplo, en memoria). */
export function setRepoForTests(repo) {
  repoPromise = Promise.resolve(repo)
}
