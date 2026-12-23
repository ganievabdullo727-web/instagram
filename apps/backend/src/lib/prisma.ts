import { PrismaPg } from '@prisma/adapter-pg'
import { databaseUrl } from '../database-url.js'
import { PrismaClient } from '../generated/prisma/client.js'

// Один клиент на всё приложение.
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl() }),
})
