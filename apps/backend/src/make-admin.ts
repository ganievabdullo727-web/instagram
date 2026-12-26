import 'dotenv/config'
import { prisma } from './lib/prisma.js'

// Админ сохтан: npm run make-admin -w @instagram/backend -- username
// Аз сайт админ шудан мумкин нест, танҳо аз ҳамин ҷо.
const username = process.argv[2]
if (!username) throw new Error('Номи одамро нависед: npm run make-admin -- username')

const { count } = await prisma.user.updateMany({ where: { username }, data: { role: 'ADMIN' } })
await prisma.$disconnect()
if (count === 0) throw new Error(`Одами @${username} ёфт нашуд`)
process.stdout.write(`@${username} акнун админ аст\n`)
