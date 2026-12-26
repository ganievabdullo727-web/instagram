import { createHash, randomBytes } from 'node:crypto'
import type { CurrentUser } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'

export const userFields = {
  id: true,
  email: true,
  username: true,
  fullName: true,
  avatarId: true,
  role: true,
} as const

export type NewSession = { token: string; expiresAt: Date; user: CurrentUser }

// Дар база танҳо хеши токен меистад: базаро дузданд ҳам, даромада наметавонанд.
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function newToken() {
  const token = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  return { token, expiresAt, tokenHash: hashToken(token) }
}

// Сеанси нав. resetUntil — то кадом вақт пароли навро бе пароли кӯҳна гузоштан мумкин.
export async function createSession(user: CurrentUser, resetUntil?: Date): Promise<NewSession> {
  const { token, tokenHash, expiresAt } = newToken()
  await prisma.session.create({ data: { userId: user.id, tokenHash, expiresAt, resetUntil } })
  return { user, token, expiresAt }
}

// Аз рӯи cookie одамро меёбем. Сеанс кӯҳна ё админ аккаунтро баста — null.
export async function findUserId(token: string): Promise<string | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null
  const session = await prisma.session.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() }, user: { bannedAt: null } },
    select: { userId: true },
  })
  return session?.userId ?? null
}

// Чанд бор дар 15 дақиқа кӯшиш карданд. Пароль ва СМС-ро аз интихоби бисёр муҳофизат мекунад.
export async function tooManyAttempts(login: string, address: string, limit = 10) {
  const createdAt = { gt: new Date(Date.now() - 15 * 60 * 1000) }
  return (await prisma.loginAttempt.count({ where: { login, address, createdAt } })) >= limit
}
