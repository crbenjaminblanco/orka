/**
 * Convierte backend/data/*.json al esquema v2 y lo carga en DynamoDB para un usuario.
 * Antes de escribir nada muestra el reporte de lo que no pudo clasificar.
 *
 *   npm run db:migrate                       → usuario "local", pide confirmar si ya hay datos
 *   npm run db:migrate -- --user <sub>       → para tu usuario de Cognito, más adelante
 *   npm run db:migrate -- --dry-run          → solo muestra el reporte y un ejemplo, no escribe
 *   npm run db:migrate -- --replace          → borra los datos que ya tenga ese usuario y carga de nuevo
 *   npm run db:migrate -- --aws              → carga en DynamoDB de AWS (perfil de AWS_PROFILE) en vez de local
 *
 * Los JSON no se tocan: quedan como respaldo.
 */
import 'dotenv/config'
import { BatchWriteCommand } from '@aws-sdk/lib-dynamodb'
import { readLegacyBundle } from '../src/repo/jsonRepo.js'
import { createDynamoClient, putUserItems, queryUserItems, userPk } from '../src/repo/dynamoRepo.js'
import { legacyToV2 } from '../src/schema/v2.js'

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const userIndex = args.indexOf('--user')
const userId = userIndex >= 0 && args[userIndex + 1] ? args[userIndex + 1] : 'local'
const table = process.env.DYNAMO_TABLE || 'orka'
const endpoint = flag('aws') ? '' : process.env.DYNAMO_ENDPOINT || 'http://localhost:8000'

const { items, report } = legacyToV2(readLegacyBundle())
const count = (prefix) => items.filter((it) => it.sk.startsWith(prefix)).length
console.log(`Usuario: ${userId} · tabla: ${table} · ${endpoint || 'AWS'}`)
console.log(
  `Ítems: ${items.length} (cuentas ${count('ACCOUNT#')}, gastos ${count('EXPENSE#')}, ingresos ${count('INCOME#')}, deudas ${count('LOAN#')}, propiedades ${count('PROPERTY#')}, perfil y salario ${count('PROFILE') + count('SALARY')})`,
)
console.log(report.length ? `Reporte (${report.length}):\n  - ${report.join('\n  - ')}` : 'Reporte: todo clasificado.')

if (flag('dry-run')) {
  console.log('\nEjemplo de deuda en v2:\n', JSON.stringify(items.find((it) => it.sk.startsWith('LOAN#')), null, 2))
  process.exit(0)
}

const client = createDynamoClient({ endpoint })
const existing = await queryUserItems(client, table, userId)
if (existing.length && !flag('replace')) {
  console.error(`\nEl usuario "${userId}" ya tiene ${existing.length} ítems. Usa --replace para borrarlos y cargar de nuevo.`)
  process.exit(1)
}
if (existing.length) {
  for (let i = 0; i < existing.length; i += 25) {
    const batch = existing.slice(i, i + 25).map((it) => ({ DeleteRequest: { Key: { pk: userPk(userId), sk: it.sk } } }))
    await client.send(new BatchWriteCommand({ RequestItems: { [table]: batch } }))
  }
  console.log(`Borré ${existing.length} ítems anteriores.`)
}
await putUserItems(client, table, userId, items)
console.log(`\nListo: ${items.length} ítems cargados. Arranca la API con DATA_SOURCE=dynamo.`)
