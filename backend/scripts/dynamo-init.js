/**
 * Crea la tabla de Orka si no existe. Clave: pk (USER#<sub>) + sk (tipo#id).
 * En local usa DYNAMO_ENDPOINT; en AWS la tabla la crea la plantilla SAM, no este script.
 *
 *   npm run db:init
 */
import 'dotenv/config'
import { CreateTableCommand, DescribeTableCommand, DynamoDBClient, waitUntilTableExists } from '@aws-sdk/client-dynamodb'

const endpoint = process.env.DYNAMO_ENDPOINT || 'http://localhost:8000'
const TableName = process.env.DYNAMO_TABLE || 'orka'
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint,
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
})

try {
  await client.send(new DescribeTableCommand({ TableName }))
  console.log(`La tabla "${TableName}" ya existe en ${endpoint}.`)
} catch (error) {
  if (error.name !== 'ResourceNotFoundException') {
    console.error(`No pude conectar con DynamoDB en ${endpoint}. ¿Corriste "npm run db:up"?`)
    console.error(error.message)
    process.exit(1)
  }
  await client.send(
    new CreateTableCommand({
      TableName,
      AttributeDefinitions: [
        { AttributeName: 'pk', AttributeType: 'S' },
        { AttributeName: 'sk', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'pk', KeyType: 'HASH' },
        { AttributeName: 'sk', KeyType: 'RANGE' },
      ],
      // Igual que en AWS: capacidad fija y baja, dentro de lo gratis.
      ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
    }),
  )
  await waitUntilTableExists({ client, maxWaitTime: 30 }, { TableName })
  console.log(`Tabla "${TableName}" creada en ${endpoint}.`)
}
