import type {
  CurrentUser,
  ErrorCode,
  LoginInput,
  PasswordInput,
  RegisterInput,
} from '@instagram/shared'
import * as argon2 from 'argon2'
import { prisma } from '../../lib/prisma.js'
import {
  createSession,
  hashToken,
  newToken,
  tooManyAttempts,
  userFields,
  type NewSession,
} from './sessions.js'

export { findUserId } from './sessions.js'

function hashPassword(password: string) {
  return argon2.hash(password, { type: argon2.argon2id })
}

// Аккаунти нав. Email ё ном банд бошад, кодашро мегӯем.
export async function register(input: RegisterInput): Promise<NewSession | ErrorCode> {
  const { email, username, fullName, password } = input
  const passwordHash = await hashPassword(password)
  const { token, expiresAt, tokenHash } = newToken()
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

// login — email ё username. Чӣ нодуруст буд, намегӯем: ҳамеша WRONG_LOGIN.
export async function login(input: LoginInput, address: string): Promise<NewSession | ErrorCode> {
  const found = await prisma.user.findFirst({
    where: { OR: [{ email: input.login }, { username: input.login }] },
    select: { ...userFields, passwordHash: true, bannedAt: true },
  })
  if (!found?.passwordHash) return 'WRONG_LOGIN'
  const { passwordHash, bannedAt, ...user } = found
  if (await tooManyAttempts(user.id, address)) return 'TOO_MANY_ATTEMPTS'
  if (!(await argon2.verify(passwordHash, input.password))) {
    await prisma.loginAttempt.create({ data: { login: user.id, address } })
    return 'WRONG_LOGIN'
  }
  if (bannedAt) return 'BANNED'
  return createSession(user)
}

export async function getCurrentUser(userId: string): Promise<CurrentUser | ErrorCode> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userFields })
  return user ?? 'UNAUTHORIZED'
}

// Танҳо аз ҳамин браузер мебароем.
export async function logout(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } })
}

export async function changePassword(
  userId: string,
  input: PasswordInput,
): Promise<ErrorCode | undefined> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  })
  if (!user?.passwordHash) return 'WRONG_PASSWORD'
  if (!(await argon2.verify(user.passwordHash, input.currentPassword))) return 'WRONG_PASSWORD'
  if (input.currentPassword === input.newPassword) return 'VALIDATION'
  const passwordHash = await hashPassword(input.newPassword)
  // Ду дархости якбора: танҳо якумаш мегузарад.
  const changed = await prisma.user.updateMany({
    where: { id: userId, passwordHash: user.passwordHash },
    data: { passwordHash },
  })
  if (!changed.count) return 'WRONG_PASSWORD'
}

// Одам линки email-ро кушод: 15 дақиқа пароли навро бе пароли кӯҳна гузошта метавонад.
// Баъд ҳамаи браузерҳои дигар аз аккаунт мебароянд.
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<ErrorCode | undefined> {
  const tokenHash = hashToken(token)
  const session = await prisma.session.findFirst({
    where: { tokenHash, resetUntil: { gt: new Date() } },
    select: { userId: true },
  })
  if (!session) return 'FORBIDDEN'
  const { userId } = session
  const passwordHash = await hashPassword(newPassword)
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId, tokenHash: { not: tokenHash } } }),
    prisma.session.update({ where: { tokenHash }, data: { resetUntil: null } }),
  ])
}
