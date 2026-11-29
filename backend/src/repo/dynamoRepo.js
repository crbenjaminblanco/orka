/**
 * Fuente DynamoDB: una tabla (`DYNAMO_TABLE`, por defecto `orka`) con
 *   pk = USER#<sub>   sk = PROFILE | SALARY | ACCOUNT#<ulid> | EXPENSE#<ulid> | INCOME#<ulid> | LOAN#<ulid> | PROPERTY#<ulid>
 * Una consulta por partición trae todo lo del usuario; el `sub` sale del token, nunca del request.
 *
 * En local apunta a DynamoDB Local (`DYNAMO_ENDPOINT=http://localhost:8000`, ver docker-compose.yml).
 * En AWS no se define endpoint y usa el rol de la Lambda.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { BatchWriteCommand, DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb'
import { env } from '../config/env.js'
import { salaryToV2, v2ToLegacy } from '../schema/v2.js'

export const userPk = (userId) => `USER#${userId}`

/** `endpoint` vacío = DynamoDB de AWS (credenciales del rol o del perfil). */
export function createDynamoClient({ endpoint = env.DYNAMO_ENDPOINT } = {}) {
  const local = Boolean(endpoint)
  const base = new DynamoDBClient({
    region: env.AWS_REGION,
    ...(local
      ? {
          endpoint,
          // DynamoDB Local acepta cualquier credencial; así no hace falta configurar AWS para desarrollar.
          credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
        }
      : {}),
  })
  return DynamoDBDocumentClient.from(base, { marshallOptions: { removeUndefinedValues: true } })
}

export async function queryUserItems(client, table, userId) {
  const items = []
  let ExclusiveStartKey
  do {
    const page = await client.send(
      new QueryCommand({
        TableName: table,
        KeyConditionExpression: 'pk = :pk',
        ExpressionAttributeValues: { ':pk': userPk(userId) },
        ExclusiveStartKey,
      }),
    )
    items.push(...(page.Items ?? []))
    ExclusiveStartKey = page.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return items
}

/** Escribe ítems v2 de un usuario en lotes de 25 (límite de DynamoDB), reintentando lo que quede pendiente. */
export async function putUserItems(client, table, userId, items) {
  const requests = items.map((it) => ({ PutRequest: { Item: { pk: userPk(userId), ...it } } }))
  for (let i = 0; i < requests.length; i += 25) {
    let pending = { [table]: requests.slice(i, i + 25) }
    for (let attempt = 0; attempt < 5 && pending[table]?.length; attempt += 1) {
      const res = await client.send(new BatchWriteCommand({ RequestItems: pending }))
      pending = res.UnprocessedItems ?? {}
      if (pending[table]?.length) await new Promise((r) => setTimeout(r, 200 * 2 ** attempt))
    }
    if (pending[table]?.length) throw new Error(`DynamoDB: ${pending[table].length} ítems sin escribir`)
  }
}

export function createDynamoRepo() {
  const client = createDynamoClient()
  const table = env.DYNAMO_TABLE
  return {
    source: 'dynamo',
    async loadUser(userId) {
      return v2ToLegacy(await queryUserItems(client, table, userId))
    },
    async saveSalary(userId, inputs) {
      await client.send(new PutCommand({ TableName: table, Item: { pk: userPk(userId), ...salaryToV2(inputs) } }))
    },
    async status() {
      try {
        await client.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': '__health__' }, Limit: 1 }))
        return { ok: true, source: 'dynamo', detail: { table, endpoint: env.DYNAMO_ENDPOINT || 'aws' } }
      } catch (error) {
        return { ok: false, source: 'dynamo', detail: { table, endpoint: env.DYNAMO_ENDPOINT || 'aws', error: error.name || error.message } }
      }
    },
  }
}
