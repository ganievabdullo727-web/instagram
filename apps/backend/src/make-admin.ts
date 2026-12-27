import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { z } from 'zod'
import { prisma } from './lib/prisma.js'
import { password, username } from './lib/validation.js'
import { hashPassword } from './modules/account/account.service.js'

// Аз сайт админ шудан мумкин нест, танҳо аз ҳамин ҷо.
// Одами тайёрро админ мекунем, профилаш намоён мемонад: npm run make-admin -w @instagram/backend -- username
// Аккаунти хизматии пинҳон месозем: npm run make-admin -w @instagram/backend -- username email
const [name, email] = process.argv.slice(2)
if (!name) throw new Error('Номро нависед: npm run make-admin -- username email')

if (email) await createAdmin()
else await promote()
await prisma.$disconnect()
process.stdout.write(`@${name} акнун админ аст\n`)

async function promote() {
  const { count } = await prisma.user.updateMany({
    where: { username: name },
    data: { role: 'ADMIN' },
  })
  if (count === 0) throw new Error(`Одами @${name} ёфт нашуд`)
}

async function createAdmin() {
  const schema = z.object({ username, password, email: z.email().toLowerCase() })
  const input = schema.safeParse({ username: name, email, password: await askPassword() })
  if (!input.success) throw new Error('Нодуруст: ' + input.error.issues[0].path.join('.'))

  const data = { username: input.data.username, email: input.data.email }
  const taken = await prisma.user.count({
    where: { OR: [{ username: data.username }, { email: data.email }] },
  })
  if (taken > 0) throw new Error('Ин ном ё email аллакай банд аст')

  const passwordHash = await hashPassword(input.data.password)
  await prisma.user.create({
    data: { ...data, passwordHash, fullName: 'Admin', role: 'ADMIN', isHidden: true },
  })
}

// Парол ҳангоми навиштан ба экран намебарояд.
async function askPassword() {
  process.stdout.write('Парол (камаш 8 аломат, намоён нест): ')
  const hidden = new Writable({ write: (_text, _encoding, done) => done() })
  const form = createInterface({ input: process.stdin, output: hidden, terminal: true })
  const text = await form.question('')
  form.close()
  process.stdout.write('\n')
  return text
}
