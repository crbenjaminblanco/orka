import 'dotenv/config'
import { createApp } from './app.js'
import { env } from './config/env.js'

const app = createApp()

const server = app.listen(env.PORT, () => {
  console.log(`Orka API (JSON) http://localhost:${env.PORT}`)
  console.log(`  Data dir: ${env.DATA_DIR}`)
  console.log(`  GET /api/v1/finance`)
  console.log(`  GET /api/v1/fx/usd-crc`)
  console.log(`  GET /api/v1/salary/aguinaldo/docs`)
  console.log(`  POST /api/v1/ai/chat`)
})

function shutdown(signal) {
  console.log(`${signal} — reiniciando…`)
  server.close(() => process.exit(0))
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
