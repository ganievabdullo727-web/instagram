import type {
  CurrentUser,
  ErrorCode,
  LoginInput,
  PasswordInput,
  RegisterInput,
} from '@instagram/shared'

import { randomBytes, createHash } from 'node:crypto'
import * as argon2 from 'argon2'
import { prisma } from '../../lib/prisma.js'

const userFields = {
  id: true,
  email: true,
  username: true,
  fullName: true,
  avatarId: true,
} as const
function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
function newSession() {
  const token = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  return { token, expiresAt, tokenHash: hashToken(token) }
}

export type NewSession = { token: string; expiresAt: Date; user: CurrentUser }

// Вызывают requireUser и Socket.IO · 001-AC7, 001-AC10
// Найти сеанс по хешу токена. Нет сеанса или истёк срок — null.
export async function findUserId(token: string): Promise<string | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    select: { userId: true },
  })
  return session?.userId ?? null
}

// POST /api/auth/register · 001-AC1, 001-AC2, 001-AC3, 001-AC11, 001-AC12
// Занято — EMAIL_TAKEN или USERNAME_TAKEN, в том числе при двух одновременных запросах.
// Пароль хешировать готовой библиотекой. Токен — 32 случайных байта, в базу писать его хеш.
export async function register(input: RegisterInput): Promise<NewSession | ErrorCode> {
  const { email, username, fullName, password } = input
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
  const { token, expiresAt, tokenHash } = newSession()
  try {
    const user = await prisma.user.create({
      data: {
        email,
        username,
        fullName,
        passwordHash,
        sessions: { create: { tokenHash, expiresAt } },
      },
      select: userFields,
    })
    return { token, expiresAt, user }
  } catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'P2002')
      throw error
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } })
    return existing ? 'EMAIL_TAKEN' : 'USERNAME_TAKEN'
  }
}

// POST /api/auth/login · 001-AC4, 001-AC5, 001-AC12, 001-AC13
// login — email или username. Любая ошибка — WRONG_LOGIN без уточнения.
// После 10 ошибок за 15 минут для пары логин и адрес — TOO_MANY_ATTEMPTS.
export async function login(input: LoginInput, address: string): Promise<NewSession | ErrorCode> {
  const found = await prisma.user.findFirst({
    where: { OR: [{ email: input.login }, { username: input.login }] },
    select: { ...userFields, passwordHash: true },
  })
  if (!found) return 'WRONG_LOGIN'
  const { passwordHash, ...user } = found
  const since = new Date(Date.now() - 15 * 60 * 1000)
  const pair = { login: user.id, address }
  const attempts = await prisma.loginAttempt.count({ where: { ...pair, createdAt: { gt: since } } })
  if (attempts >= 10) return 'TOO_MANY_ATTEMPTS'
  if (!(await argon2.verify(passwordHash, input.password))) {
    await prisma.loginAttempt.create({ data: pair })
    return 'WRONG_LOGIN'
  }
  const { token, tokenHash, expiresAt } = newSession()
  await prisma.session.create({ data: { userId: user.id, tokenHash, expiresAt } })
  return { user, token, expiresAt }
}

// GET /api/auth/me · 001-AC4
export async function getCurrentUser(userId: string): Promise<CurrentUser | ErrorCode> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userFields })
  return user ?? 'UNAUTHORIZED'
}

// POST /api/auth/logout · 001-AC10
// Удалить только этот сеанс. Вместе с 012 отключить его события.
export async function logout(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } })
}

// PATCH /api/auth/password · 001-AC8, 001-AC9
// Текущий пароль не подошёл — WRONG_PASSWORD, старый пароль остаётся.
export async function changePassword(
  userId: string,
  input: PasswordInput,
): Promise<ErrorCode | undefined> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  })
  if (!user || !(await argon2.verify(user.passwordHash, input.currentPassword)))
    return 'WRONG_PASSWORD'
  if (input.currentPassword === input.newPassword) return 'VALIDATION'
  const passwordHash = await argon2.hash(input.newPassword, { type: argon2.argon2id })
  const changed = await prisma.user.updateMany({
    where: { id: userId, passwordHash: user.passwordHash },
    data: { passwordHash },
  })
  if (!changed.count) return 'WRONG_PASSWORD'
  return undefined
}
