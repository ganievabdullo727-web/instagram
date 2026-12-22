import pg from 'pg'
import { databaseUrl } from './database-url.js'

const connectionString = databaseUrl()
if (!connectionString) {
  throw new Error('Задайте POSTGRES_PASSWORD в .env корня проекта.')
}
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 })
try {
  await client.connect()
  const result = await client.query<{ value: number }>('SELECT 1 AS value')
  if (result.rows[0]?.value !== 1) throw new Error()
  console.log('PostgreSQL отвечает на SELECT 1.')
} catch {
  console.error('Проверка PostgreSQL не прошла. Проверьте Docker Compose, порт и пароль.')
  process.exitCode = 1
} finally {
  await client.end()
}
