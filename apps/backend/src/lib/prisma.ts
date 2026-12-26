import { PrismaPg } from '@prisma/adapter-pg'
import { databaseUrl } from '../database-url.js'
import { PrismaClient } from '../generated/prisma/client.js'

// Як клиент барои тамоми барнома.
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl() }),
})
