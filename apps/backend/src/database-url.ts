import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'

config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true })

export function databaseUrl() {
  // Хостинг отдаёт готовую строку подключения. Локально она собирается из настроек Docker.
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  const password = process.env.POSTGRES_PASSWORD
  if (!password) return undefined
  const port = Number(process.env.POSTGRES_PORT || '5432')
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('POSTGRES_PORT должен быть целым числом от 1 до 65535.')
  }
  return `postgresql://instagram:${encodeURIComponent(password)}@127.0.0.1:${port}/instagram`
}
