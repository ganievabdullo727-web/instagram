import { prisma } from '../src/lib/prisma.js'
import { fillDemo } from '../src/modules/seed/demo.service.js'

// Одамон, пост, Reels ва Stories-и намоишӣ: npm run db:demo -w @instagram/backend -- username
// username — номи шумо: Stories-и онҳо дар лентаи шумо мебароянд. Бе ном ҳам кор мекунад.
try {
  const added = await fillDemo(process.argv[2])
  process.stdout.write(`Одамони нав: ${added}. Stories нав шуданд.\n`)
} finally {
  await prisma.$disconnect()
}
