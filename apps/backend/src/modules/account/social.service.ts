import { randomInt } from 'node:crypto'
import type { ErrorCode } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { createSession, tooManyAttempts, userFields, type NewSession } from './sessions.js'
import { checkSmsCode, sendSmsCode, supabaseReady, type Identity } from './supabase.js'

// Аз «ali.v+1@mail.ru» номи «ali.v1» месозем. Банд бошад, дар охираш рақам мегузорем.
async function freeUsername(identity: Identity) {
  const text = identity.email?.split('@')[0] ?? 'user'
  const base =
    text
      .toLowerCase()
      .replace(/[^a-z0-9._]/g, '')
      .slice(0, 20) || 'user'
  let username = base
  while (/^\.+$/.test(username) || (await prisma.user.count({ where: { username } })) > 0) {
    username = base.replace(/^\.+$/, 'user') + randomInt(1000, 1_000_000)
  }
  return username
}

// Одамро аз рӯи Supabase, email ё телефон меёбем. Набошад — аккаунти нав месозем.
export async function loginWith(
  identity: Identity,
  resetPassword = false,
): Promise<NewSession | ErrorCode> {
  const { authId, email, phone, fullName } = identity
  if (!email && !phone) return 'FORBIDDEN'
  const known = await prisma.user.findUnique({
    where: { authId },
    select: { ...userFields, bannedAt: true },
  })
  const found =
    known ??
    (await prisma.user.findFirst({
      where: email ? { email } : { phone },
      select: { ...userFields, bannedAt: true },
    }))
  if (found?.bannedAt) return 'BANNED'
  const resetUntil = resetPassword ? new Date(Date.now() + 15 * 60 * 1000) : undefined

  if (found) {
    const { id, email, username, fullName, avatarId, role } = found
    const user = { id, email, username, fullName, avatarId, role }
    if (!known) {
      // Email дар регистратсия тасдиқ нашуда буд: касе метавонист бо почтаи бегона аккаунт созад.
      // Барои ҳамин пароли кӯҳна ва сеансҳои кӯҳна дигар кор намекунанд.
      await prisma.$transaction([
        prisma.session.deleteMany({ where: { userId: user.id } }),
        prisma.user.update({ where: { id: user.id }, data: { authId, passwordHash: null } }),
      ])
    }
    return createSession(user, resetUntil)
  }
  // Барқарор кардани парол аккаунти нав намесозад.
  if (resetPassword) return 'NOT_FOUND'
  const username = await freeUsername(identity)
  const user = await prisma.user.create({
    data: { authId, email, phone, username, fullName: fullName || username },
    select: userFields,
  })
  return createSession(user)
}

// СМС пулакист: дар 15 дақиқа 3 то ба як рақам ва 10 то аз як суроға.
export async function requestSms(phone: string, address: string): Promise<ErrorCode | undefined> {
  if (!supabaseReady) return 'NOT_READY'
  const createdAt = { gt: new Date(Date.now() - 15 * 60 * 1000) }
  const toPhone = await prisma.loginAttempt.count({ where: { login: 'sms:' + phone, createdAt } })
  if (toPhone >= 3 || (await tooManyAttempts('sms', address))) return 'TOO_MANY_ATTEMPTS'
  await prisma.loginAttempt.createMany({
    data: [
      { login: 'sms:' + phone, address },
      { login: 'sms', address },
    ],
  })
  if (!(await sendSmsCode(phone))) return 'SMS_FAILED'
}

export async function loginWithSms(
  phone: string,
  code: string,
  address: string,
): Promise<NewSession | ErrorCode> {
  if (!supabaseReady) return 'NOT_READY'
  const login = 'code:' + phone
  if (await tooManyAttempts(login, address)) return 'TOO_MANY_ATTEMPTS'
  const identity = await checkSmsCode(phone, code)
  if (!identity?.phone) {
    await prisma.loginAttempt.create({ data: { login, address } })
    return 'WRONG_CODE'
  }
  return loginWith({ ...identity, email: null })
}
