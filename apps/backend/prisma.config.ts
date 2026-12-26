import { defineConfig } from 'prisma/config'
import { databaseUrl } from './src/database-url.js'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Миграциям нужно прямое подключение, без пула.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? databaseUrl() },
})
