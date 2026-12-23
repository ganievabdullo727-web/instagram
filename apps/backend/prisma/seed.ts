import { prisma } from '../src/lib/prisma.js'
import { fillDatabase } from '../src/modules/seed/seed.service.js'

// Запуск: npm run db:seed. Логику пишет Dev 2 · Murod в src/modules/seed/seed.service.ts.
try {
  await fillDatabase()
  console.log('Демонстрационные данные готовы.')
} finally {
  await prisma.$disconnect()
}
